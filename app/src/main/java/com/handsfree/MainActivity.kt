package com.handsfree

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.text.InputType
import android.view.View
import android.widget.Button
import android.widget.CheckBox
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/** One-time setup, the on/off switch, and a box for typing a task instead of speaking it. */
class MainActivity : Activity() {
    private lateinit var settings: Settings
    private lateinit var status: TextView
    private lateinit var access: Button
    private lateinit var mic: Button
    private lateinit var toggle: Button
    private lateinit var column: LinearLayout

    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        settings = Settings(this)
        val pad = (20 * resources.displayMetrics.density).toInt()
        column = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(pad, pad, pad, pad) }

        status = label("", 18f)
        label("Setup", 22f)
        val key = field("Claude API key", if (settings.apiKey.isEmpty()) "" else MASK, InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD)
        val wake = field("Wake phrase", settings.wakePhrase, InputType.TYPE_CLASS_TEXT)
        val offline = CheckBox(this).apply { text = "Recognise speech on the phone when available"; isChecked = settings.offlineSpeech }
        column.addView(offline)
        button("Save") {
            if (key.text.toString() != MASK) settings.apiKey = key.text.toString()
            settings.wakePhrase = wake.text.toString()
            settings.offlineSpeech = offline.isChecked
            refresh()
        }
        mic = button("Allow microphone") {
            val wanted = mutableListOf(Manifest.permission.RECORD_AUDIO)
            if (Build.VERSION.SDK_INT >= 33) wanted += Manifest.permission.POST_NOTIFICATIONS
            requestPermissions(wanted.toTypedArray(), 1)
        }
        access = button("Allow screen control") { startActivity(Intent(android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS)) }
        toggle = button("") {
            if (VoiceService.instance == null) VoiceService.start(this) else stopService(Intent(this, VoiceService::class.java))
            toggle.postDelayed({ refresh() }, 400)
        }
        label("Try it by typing", 22f)
        val task = field("For example: open the clock and set a 5 minute timer", "", InputType.TYPE_CLASS_TEXT)
        button("Run") {
            if (hasMic() && task.text.isNotBlank()) {
                VoiceService.start(this, task.text.toString())
                moveTaskToBack(true)
            } else refresh()
        }
        label("While a task runs, text and pictures from your screen are sent to Claude. Say \"stop\" or touch the dark label at the top to stop.", 14f)
        setContentView(ScrollView(this).apply { fitsSystemWindows = true; addView(column) })
    }

    override fun onResume() { super.onResume(); refresh() }
    override fun onRequestPermissionsResult(code: Int, permissions: Array<out String>, results: IntArray) = refresh()

    private fun hasMic() = checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED

    private fun refresh() {
        val listening = VoiceService.instance != null
        mic.visibility = if (hasMic()) View.GONE else View.VISIBLE
        access.visibility = if (ControlService.instance != null) View.GONE else View.VISIBLE
        toggle.isEnabled = hasMic()
        toggle.text = if (listening) "Stop listening" else "Start listening"
        status.text = when {
            settings.apiKey.isEmpty() -> "Add your Claude API key to begin."
            !hasMic() -> "Microphone access is needed."
            ControlService.instance == null -> "Turn on Handsfree under Accessibility."
            listening -> "Listening. Say \"${settings.wakePhrase}\" and then what you want."
            else -> "Ready. Start listening."
        }
    }

    private fun label(s: String, size: Float) = TextView(this).apply { text = s; textSize = size; setPadding(0, 24, 0, 12) }.also(column::addView)
    private fun field(hintText: String, value: String, type: Int) =
        EditText(this).apply { hint = hintText; inputType = type; setText(value) }.also(column::addView)
    private fun button(s: String, onClick: () -> Unit) =
        Button(this).apply { text = s; isAllCaps = false; setOnClickListener { onClick() } }.also(column::addView)

    private companion object { const val MASK = "••••••••" }
}
