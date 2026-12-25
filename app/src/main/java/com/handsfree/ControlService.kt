package com.handsfree

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.Path
import android.graphics.PixelFormat
import android.graphics.Rect
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Base64
import android.view.Display
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.view.accessibility.AccessibilityNodeInfo.AccessibilityAction
import android.view.accessibility.AccessibilityWindowInfo
import android.widget.TextView
import com.handsfree.core.Element
import com.handsfree.core.Phone
import com.handsfree.core.PhoneException
import com.handsfree.core.Screen
import java.io.ByteArrayOutputStream
import java.util.concurrent.CompletableFuture
import java.util.concurrent.TimeUnit

/** Reads the screen and performs gestures. [Phone] methods are called from the agent's worker thread. */
class ControlService : AccessibilityService(), Phone {
    private val main = Handler(Looper.getMainLooper())
    private var chip: TextView? = null
    private var status: String? = null
    private var chipHidden = false
    private var nodes = emptyList<AccessibilityNodeInfo>()
    @Volatile private var lastChange = 0L

    override fun onServiceConnected() { instance = this }
    override fun onInterrupt() = Unit
    override fun onAccessibilityEvent(event: AccessibilityEvent) { lastChange = SystemClock.uptimeMillis() }

    override fun onDestroy() {
        if (instance === this) instance = null
        chip?.let { runCatching { getSystemService(WindowManager::class.java).removeView(it) } }
        super.onDestroy()
    }

    // ---- Reading the screen ----

    private val display: Rect get() = getSystemService(WindowManager::class.java).maximumWindowMetrics.bounds
    /** Screenshot pixels per screen pixel. */
    private val scale: Float get() = display.let { minOf(1f, IMAGE_LONG_EDGE / maxOf(it.width(), it.height())) }
    private fun toScreen(v: Int) = v / scale

    override fun screen(withImage: Boolean): Screen {
        settle()
        val found = mutableListOf<AccessibilityNodeInfo>()
        val lines = StringBuilder()
        val s = scale
        val activeApp = rootInActiveWindow?.packageName?.toString()
        lines.append("App: ${activeApp?.let(::appLabel) ?: "unknown"}. Size: ${(display.width() * s).toInt()}x${(display.height() * s).toInt()}\n")

        fun visit(node: AccessibilityNodeInfo, coveredBy: String) {
            if (found.size >= MAX_ELEMENTS || !node.isVisibleToUser) return
            val actionable = node.isClickable || node.isEditable || node.isCheckable || node.isLongClickable || node.isScrollable
            val own = ownText(node)
            val label = if (own.isEmpty() && actionable && !node.isScrollable) descendantText(node) else own
            // A button's inner text is already in the button's label.
            val shown = actionable || (own.isNotEmpty() && !coveredBy.contains(own))
            if (shown) {
                val r = Rect().also(node::getBoundsInScreen)
                if (r.intersect(display)) {
                    lines.append('[').append(found.size).append("] ").append(describe(node, label))
                        .append(" (").append((r.centerX() * s).toInt()).append(',').append((r.centerY() * s).toInt()).append(")\n")
                    found += node
                }
            }
            val covered = if (actionable && !node.isScrollable) label else coveredBy
            for (i in 0 until node.childCount) node.getChild(i)?.let { visit(it, covered) }
        }

        windows.filter { it.type != AccessibilityWindowInfo.TYPE_INPUT_METHOD }
            .mapNotNull { it.root }
            .filter { it.packageName != packageName }
            .forEach { visit(it, "") }
        nodes = found
        if (found.size >= MAX_ELEMENTS) lines.append("(more elements not listed)\n")
        if (windows.any { it.type == AccessibilityWindowInfo.TYPE_INPUT_METHOD }) lines.append("The keyboard is open.\n")

        // Games, canvases and some web views expose almost nothing, so show the picture unasked.
        val image = if (withImage || found.size < 5) screenshot(required = withImage) else null
        return Screen(lines.toString().trim(), image)
    }

    private fun describe(n: AccessibilityNodeInfo, label: String): String = buildString {
        append(when {
            n.isPassword -> "password field"
            n.isEditable -> "text field"
            n.isCheckable -> if (n.isChecked) "switch(on)" else "switch(off)"
            n.isScrollable -> "scrollable"
            n.isClickable || n.isLongClickable -> "button"
            else -> "text"
        })
        if (label.isNotEmpty()) append(" \"").append(label.take(200)).append('"')
        else n.viewIdResourceName?.let { append(" id=").append(it.substringAfterLast('/')) }
        if (n.isSelected) append(" selected")
        if (n.isFocused && n.isEditable) append(" focused")
        if (!n.isEnabled) append(" disabled")
    }

    private fun ownText(n: AccessibilityNodeInfo): String {
        if (n.isPassword) return n.hintText?.toString().orEmpty()
        val parts = listOfNotNull(n.text, n.contentDescription, n.hintText.takeIf { n.text.isNullOrEmpty() }, n.stateDescription)
        return parts.map { it.toString().replace(Regex("\\s+"), " ").trim() }.filter { it.isNotEmpty() }.distinct().joinToString(", ")
    }

    private fun descendantText(n: AccessibilityNodeInfo, depth: Int = 0): String {
        if (depth > 6) return ""
        return (0 until n.childCount).mapNotNull { n.getChild(it) }.filter { it.isVisibleToUser }
            .map { c -> ownText(c).ifEmpty { descendantText(c, depth + 1) } }
            .filter { it.isNotEmpty() }.joinToString(", ").take(200)
    }

    /** Waits until the screen stops changing, within reason. */
    private fun settle() {
        val start = SystemClock.uptimeMillis()
        Thread.sleep(300)
        while (true) {
            val now = SystemClock.uptimeMillis()
            if (now - lastChange > 400 || now - start > 3000) return
            Thread.sleep(100)
        }
    }

    private fun screenshot(required: Boolean): String? = withoutChip {
        var error = 0
        repeat(3) {
            val result = CompletableFuture<Any>()
            takeScreenshot(Display.DEFAULT_DISPLAY, mainExecutor, object : TakeScreenshotCallback {
                override fun onSuccess(shot: ScreenshotResult) { result.complete(shot) }
                override fun onFailure(code: Int) { result.complete(code) }
            })
            when (val r = result.get(10, TimeUnit.SECONDS)) {
                is ScreenshotResult -> return@withoutChip encode(r)
                is Int -> error = r
            }
            Thread.sleep(1000) // Android limits how often screenshots may be taken.
        }
        if (required) throw PhoneException("No screenshot available (code $error). The app may block screenshots; use the element list from other tools.")
        null
    }

    private fun encode(shot: ScreenshotResult): String {
        val hardware = shot.hardwareBuffer.use { Bitmap.wrapHardwareBuffer(it, shot.colorSpace)!!.copy(Bitmap.Config.ARGB_8888, false) }
        val s = scale
        val small = Bitmap.createScaledBitmap(hardware, (hardware.width * s).toInt(), (hardware.height * s).toInt(), true)
        val out = ByteArrayOutputStream()
        small.compress(Bitmap.CompressFormat.JPEG, 75, out)
        return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
    }

    // ---- Acting ----

    private fun node(id: Int): AccessibilityNodeInfo {
        val n = nodes.getOrNull(id) ?: throw PhoneException("There is no element $id on the latest screen.")
        if (!n.refresh()) throw PhoneException("Element $id is gone; the screen changed. Use look.")
        return n
    }

    private fun focusedField() = findFocus(AccessibilityNodeInfo.FOCUS_INPUT)

    override fun find(element: Int?, x: Int?, y: Int?): Element? {
        if (element == null && x != null && y != null) {
            val px = toScreen(x).toInt()
            val py = toScreen(y).toInt()
            val top = windows.filter { it.type != AccessibilityWindowInfo.TYPE_ACCESSIBILITY_OVERLAY }
                .firstOrNull { w -> Rect().also(w::getBoundsInScreen).contains(px, py) }?.root ?: return null
            return deepestActionable(top, px, py)?.let(::toElement)
                ?: Element("", isOwnApp = top.packageName == packageName)
        }
        return (if (element != null) node(element) else focusedField())?.let(::toElement)
    }

    private fun deepestActionable(n: AccessibilityNodeInfo, x: Int, y: Int): AccessibilityNodeInfo? {
        if (!n.isVisibleToUser || !Rect().also(n::getBoundsInScreen).contains(x, y)) return null
        for (i in n.childCount - 1 downTo 0) n.getChild(i)?.let { c -> deepestActionable(c, x, y)?.let { return it } }
        return n.takeIf { it.isClickable || it.isEditable || it.isLongClickable }
    }

    private fun toElement(n: AccessibilityNodeInfo) = Element(
        // For a field, what it is for; not its contents, which the agent itself may have typed.
        if (n.isEditable) listOfNotNull(n.hintText, n.contentDescription).joinToString(", ") else ownText(n).ifEmpty { descendantText(n) },
        n.viewIdResourceName.orEmpty(), n.isPassword, n.packageName == packageName)

    override fun tap(element: Int?, x: Int?, y: Int?, long: Boolean) {
        if (element == null) return gesture(toScreen(x!!), toScreen(y!!), duration = if (long) 800 else 60)
        val n = node(element)
        if (!n.isEnabled) throw PhoneException("Element $element is disabled.")
        val action = if (long) AccessibilityNodeInfo.ACTION_LONG_CLICK else AccessibilityNodeInfo.ACTION_CLICK
        var target: AccessibilityNodeInfo? = n
        while (target != null && !(if (long) target.isLongClickable else target.isClickable)) target = target.parent
        if (target?.performAction(action) == true) return
        val r = Rect().also(n::getBoundsInScreen)
        gesture(r.exactCenterX(), r.exactCenterY(), duration = if (long) 800 else 60)
    }

    override fun type(element: Int?, text: String, submit: Boolean) {
        val n = element?.let(::node) ?: focusedField() ?: throw PhoneException("No text field is focused. Tap one first.")
        if (!n.isFocused) n.performAction(AccessibilityNodeInfo.ACTION_FOCUS)
        val args = Bundle().apply { putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text) }
        if (!n.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)) {
            throw PhoneException("This element does not accept text. Tap it to open the real input field, then type.")
        }
        if (submit) {
            Thread.sleep(300)
            n.refresh()
            if (!n.performAction(AccessibilityAction.ACTION_IME_ENTER.id)) {
                throw PhoneException("The text was entered, but Enter is not supported here. Tap the on-screen button instead.")
            }
        }
    }

    override fun scroll(direction: String, element: Int?) {
        val area = Rect(display)
        val n = element?.let(::node) ?: nodes.filter { it.isScrollable && it.refresh() }.maxByOrNull { r ->
            Rect().also(r::getBoundsInScreen).let { it.width().toLong() * it.height() }
        }
        val action = when (direction) {
            "up" -> AccessibilityAction.ACTION_SCROLL_UP
            "down" -> AccessibilityAction.ACTION_SCROLL_DOWN
            "left" -> AccessibilityAction.ACTION_SCROLL_LEFT
            "right" -> AccessibilityAction.ACTION_SCROLL_RIGHT
            else -> throw PhoneException("Direction must be up, down, left or right.")
        }
        if (n != null) {
            if (n.performAction(action.id)) return
            n.getBoundsInScreen(area)
            if (!area.intersect(display)) area.set(display)
        }
        val (cx, cy) = area.exactCenterX() to area.exactCenterY()
        val (dx, dy) = area.width() * 0.3f to area.height() * 0.3f
        // The finger moves opposite to the content being revealed.
        when (direction) {
            "down" -> gesture(cx, cy + dy, cx, cy - dy, 350)
            "up" -> gesture(cx, cy - dy, cx, cy + dy, 350)
            "right" -> gesture(cx + dx, cy, cx - dx, cy, 350)
            else -> gesture(cx - dx, cy, cx + dx, cy, 350)
        }
    }

    override fun swipe(x1: Int, y1: Int, x2: Int, y2: Int) = gesture(toScreen(x1), toScreen(y1), toScreen(x2), toScreen(y2), 500)

    private fun gesture(x1: Float, y1: Float, x2: Float = x1, y2: Float = y1, duration: Long) {
        val d = display
        fun fx(v: Float) = v.coerceIn(0f, d.width() - 1f)
        fun fy(v: Float) = v.coerceIn(0f, d.height() - 1f)
        val path = Path().apply { moveTo(fx(x1), fy(y1)); if (x1 != x2 || y1 != y2) lineTo(fx(x2), fy(y2)) }
        val stroke = GestureDescription.Builder().addStroke(GestureDescription.StrokeDescription(path, 0, duration)).build()
        val done = CompletableFuture<Boolean>()
        withoutChip {
            val accepted = dispatchGesture(stroke, object : GestureResultCallback() {
                override fun onCompleted(g: GestureDescription?) { done.complete(true) }
                override fun onCancelled(g: GestureDescription?) { done.complete(false) }
            }, main)
            if (!accepted || !done.get(5, TimeUnit.SECONDS)) throw PhoneException("Android cancelled the gesture. Try again.")
        }
    }

    override fun press(key: String) {
        val action = when (key) {
            "back" -> GLOBAL_ACTION_BACK
            "home" -> GLOBAL_ACTION_HOME
            "recents" -> GLOBAL_ACTION_RECENTS
            "notifications" -> GLOBAL_ACTION_NOTIFICATIONS
            "quick_settings" -> GLOBAL_ACTION_QUICK_SETTINGS
            else -> throw PhoneException("Unknown key $key.")
        }
        if (!performGlobalAction(action)) throw PhoneException("Android refused the $key key.")
    }

    override fun openApp(name: String): String {
        val launcher = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val apps = packageManager.queryIntentActivities(launcher, 0)
            .filter { it.activityInfo.packageName != packageName }
            .map { it.loadLabel(packageManager).toString() to it.activityInfo }
        val wanted = simplify(name)
        val (label, info) = apps.firstOrNull { simplify(it.first) == wanted }
            ?: apps.filter { wanted.isNotEmpty() && simplify(it.first).contains(wanted) }.minByOrNull { it.first.length }
            ?: throw PhoneException("No app named \"$name\". Installed: ${apps.map { it.first }.distinct().sorted().joinToString(", ")}")
        startActivity(launcher.setClassName(info.packageName, info.name)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED))
        Thread.sleep(700)
        return label
    }

    override fun openUrl(url: String) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (e: android.content.ActivityNotFoundException) {
            throw PhoneException("No app can open that link.")
        }
        Thread.sleep(700)
    }

    private fun simplify(s: String) = s.lowercase().filter { it.isLetterOrDigit() }
    private fun appLabel(pkg: String) = runCatching {
        packageManager.getApplicationLabel(packageManager.getApplicationInfo(pkg, 0)).toString()
    }.getOrDefault(pkg)

    // ---- Status chip: shows what is happening; touching it stops the task ----

    /** Pass null to hide it. Any thread. */
    fun showStatus(text: String?) = main.post { status = text; updateChip() }

    private fun updateChip() {
        val view = chip ?: makeChip().also { chip = it }
        view.text = "■  ${status.orEmpty()}"
        view.visibility = if (status == null || chipHidden) View.GONE else View.VISIBLE
    }

    private fun makeChip(): TextView {
        val dp = resources.displayMetrics.density
        val view = TextView(this).apply {
            setTextColor(Color.WHITE)
            textSize = 14f
            setPadding((16 * dp).toInt(), (10 * dp).toInt(), (16 * dp).toInt(), (10 * dp).toInt())
            background = GradientDrawable().apply { setColor(0xE61F2937.toInt()); cornerRadius = 24 * dp }
            contentDescription = "Stop Handsfree"
            setOnClickListener { VoiceService.instance?.stopTask() }
        }
        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE, PixelFormat.TRANSLUCENT,
        ).apply { gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL; y = (40 * dp).toInt() }
        getSystemService(WindowManager::class.java).addView(view, params)
        return view
    }

    /** Keeps the chip out of screenshots and out of the way of the agent's own taps. */
    private fun <T> withoutChip(block: () -> T): T {
        try {
            main.post { chipHidden = true; updateChip() }
            Thread.sleep(100)
            return block()
        } finally {
            main.post { chipHidden = false; updateChip() }
        }
    }

    companion object {
        /** Null while the user has not switched the service on in Accessibility settings. */
        @Volatile var instance: ControlService? = null
            private set
        private const val IMAGE_LONG_EDGE = 1280f
        private const val MAX_ELEMENTS = 150
    }
}
