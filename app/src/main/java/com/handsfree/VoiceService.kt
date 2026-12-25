package com.handsfree

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.KeyguardManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Bundle
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.util.Log
import com.handsfree.core.Agent
import com.handsfree.core.Claude
import com.handsfree.core.ClaudeException
import com.handsfree.core.Speech
import com.handsfree.core.User
import java.util.concurrent.CompletableFuture
import java.util.concurrent.TimeUnit
import java.util.concurrent.TimeoutException

/**
 * Listens for the wake phrase, runs tasks, and speaks. Everything except the agent's worker thread
 * runs on the main thread.
 */
class VoiceService : Service(), User {
    private val main = Handler(Looper.getMainLooper())
    private lateinit var settings: Settings
    private lateinit var tts: TextToSpeech
    private var recognizer: SpeechRecognizer? = null
    private var ttsReady = false
    private var failures = 0

    /** Set while a question is waiting for the user's reply. */
    private var pendingAnswer: CompletableFuture<String?>? = null
    /** After a bare "hey phone", the next utterance is the command until this time. */
    private var commandUntil = 0L
    private var speaking: String? = null
    private var afterSpeech: (() -> Unit)? = null
    private var utterance = 0

    private var agent: Agent? = null
    private var worker: Thread? = null
    private var wakeLock: PowerManager.WakeLock? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        instance = this
        settings = Settings(this)
        getSystemService(NotificationManager::class.java)
            .createNotificationChannel(NotificationChannel(CHANNEL, "Listening", NotificationManager.IMPORTANCE_LOW))
        goForeground()
        tts = TextToSpeech(this) { status ->
            ttsReady = status == TextToSpeech.SUCCESS
        }
        tts.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(id: String) = Unit
            override fun onDone(id: String) { main.post { finishSpeaking(id) } }
            @Deprecated("Deprecated in Java") override fun onError(id: String) { main.post { finishSpeaking(id) } }
        })
        listen(0)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action != ACTION_OFF) goForeground() // Required after every startForegroundService call.
        when (intent?.action) {
            ACTION_OFF -> stopSelf()
            ACTION_RUN -> intent.getStringExtra(EXTRA_TASK)?.let(::startTask)
        }
        return START_NOT_STICKY // Android doesn't allow restarting microphone access from the background.
    }

    override fun onDestroy() {
        instance = null
        stopTask(quiet = true)
        main.removeCallbacksAndMessages(null)
        recognizer?.destroy()
        tts.shutdown()
        super.onDestroy()
    }

    private fun goForeground() = startForeground(1, notification(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)

    private fun notification(): Notification {
        val open = PendingIntent.getActivity(this, 0, Intent(this, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
        val off = PendingIntent.getService(this, 1, Intent(this, VoiceService::class.java).setAction(ACTION_OFF), PendingIntent.FLAG_IMMUTABLE)
        return Notification.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_mic)
            .setContentTitle("Say \"${settings.wakePhrase}\"")
            .setContentText("The microphone is on.")
            .setContentIntent(open)
            .addAction(Notification.Action.Builder(null, "Turn off", off).build())
            .setOngoing(true)
            .build()
    }

    // ---- Hearing ----

    private val startListening = Runnable { listenNow() }
    /** Some recognizers go silent without reporting an error. */
    private val watchdog = Runnable { listen(0) }

    private fun listen(delayMs: Long) {
        main.removeCallbacks(startListening)
        main.removeCallbacks(watchdog)
        main.postDelayed(startListening, delayMs)
    }

    private fun listenNow() {
        if (speaking != null) return // Otherwise it would hear itself.
        recognizer?.destroy()
        val r = if (android.os.Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(this) && settings.offlineSpeech) {
            SpeechRecognizer.createOnDeviceSpeechRecognizer(this)
        } else {
            SpeechRecognizer.createSpeechRecognizer(this)
        }
        recognizer = r
        r.setRecognitionListener(object : RecognitionListener {
            private fun current() = recognizer === r
            override fun onResults(results: Bundle) {
                if (!current()) return
                failures = 0
                val heard = results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION).orEmpty()
                listen(200)
                if (heard.isNotEmpty()) onHeard(heard)
            }
            override fun onError(error: Int) {
                if (!current()) return
                when (error) {
                    SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> { failures = 0; listen(200) }
                    SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS -> { Log.e(TAG, "No microphone permission"); stopSelf() }
                    else -> {
                        Log.w(TAG, "Recognizer error $error")
                        failures++
                        listen(minOf(10_000L, 500L shl minOf(failures, 5)))
                    }
                }
            }
            override fun onReadyForSpeech(params: Bundle?) = Unit
            override fun onBeginningOfSpeech() = Unit
            override fun onRmsChanged(rms: Float) = Unit
            override fun onBufferReceived(buffer: ByteArray?) = Unit
            override fun onEndOfSpeech() = Unit
            override fun onPartialResults(partial: Bundle?) = Unit
            override fun onEvent(type: Int, params: Bundle?) = Unit
        })
        r.startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5))
        main.postDelayed(watchdog, 40_000)
    }

    /** [alternatives] are guesses at the same utterance, best first. */
    private fun onHeard(alternatives: List<String>) {
        val best = alternatives.first()
        val question = pendingAnswer
        val command = alternatives.firstNotNullOfOrNull { Speech.afterWakePhrase(it, settings.wakePhrase) }
        when {
            question != null -> {
                pendingAnswer = null
                question.complete(best)
                if (Speech.isStop(best) && best.trim().lowercase().startsWith("stop")) stopTask()
            }
            worker != null -> if (Speech.isStop(command ?: best)) stopTask()
            command != null && command.isNotEmpty() -> startTask(command)
            command != null -> speak("Yes?") { commandUntil = System.currentTimeMillis() + 10_000 }
            System.currentTimeMillis() < commandUntil -> {
                commandUntil = 0
                if (!Speech.isStop(best)) startTask(best)
            }
        }
    }

    // ---- Speaking ----

    private fun speak(text: String, then: () -> Unit = {}) {
        main.removeCallbacks(startListening)
        main.removeCallbacks(watchdog)
        recognizer?.destroy()
        recognizer = null
        val id = "u${++utterance}"
        speaking = id
        afterSpeech = then
        if (!ttsReady || tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, id) != TextToSpeech.SUCCESS) {
            Log.w(TAG, "Text to speech unavailable")
            finishSpeaking(id)
        }
    }

    private fun finishSpeaking(id: String) {
        if (speaking != id) return
        speaking = null
        val then = afterSpeech
        afterSpeech = null
        then?.invoke()
        if (speaking == null) listen(150)
    }

    // ---- User, called from the worker thread ----

    override fun ask(question: String): String? {
        val answer = CompletableFuture<String?>()
        main.post {
            if (agent == null) return@post
            ControlService.instance?.showStatus(question)
            speak(question) { pendingAnswer = answer }
        }
        return try {
            // Long enough to read a question aloud and hear the reply.
            answer.get(45, TimeUnit.SECONDS)
        } catch (e: TimeoutException) {
            main.post { if (pendingAnswer === answer) pendingAnswer = null }
            null
        }
    }

    override fun progress(status: String) {
        main.post { if (agent != null) ControlService.instance?.showStatus(status) }
    }

    // ---- Tasks ----

    private fun startTask(task: String) {
        if (worker != null) return
        val phone = ControlService.instance
        val key = settings.apiKey
        when {
            phone == null -> return speak("Please turn on Handsfree in accessibility settings first.")
            key.isEmpty() -> return speak("Please add your Claude API key in the app first.")
        }
        wakeScreen()
        if (getSystemService(KeyguardManager::class.java).isDeviceLocked) {
            releaseScreen()
            return speak("Your phone is locked. Please unlock it, then ask me again.")
        }
        val a = Agent(Claude(key), phone!!, this)
        agent = a
        phone.showStatus("Starting…")
        worker = Thread({
            val result = try {
                a.run(task)
            } catch (e: InterruptedException) {
                "Stopped."
            } catch (e: ClaudeException) {
                e.message!!
            } catch (e: Exception) {
                Log.e(TAG, "Task failed", e)
                "Something went wrong, so I stopped."
            }
            main.post {
                if (agent === a) {
                    endTask()
                    speak(result)
                }
            }
        }, "agent").apply { start() }
        speak("Okay.")
    }

    /** Main thread. Takes effect at once: the worker makes no further actions after this. */
    fun stopTask(quiet: Boolean = false) {
        val a = agent ?: return
        a.cancel()
        worker?.interrupt()
        endTask()
        if (!quiet) speak("Stopped.")
    }

    private fun endTask() {
        agent = null
        worker = null
        pendingAnswer = null
        releaseScreen()
        ControlService.instance?.showStatus(null)
    }

    @Suppress("DEPRECATION") // The replacement only works for activities, and this must wake the screen from a service.
    private fun wakeScreen() {
        wakeLock = getSystemService(PowerManager::class.java)
            .newWakeLock(PowerManager.SCREEN_BRIGHT_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP, "handsfree:task")
            .apply { acquire(20 * 60_000L) }
    }

    private fun releaseScreen() {
        wakeLock?.let { if (it.isHeld) it.release() }
        wakeLock = null
    }

    companion object {
        @Volatile var instance: VoiceService? = null
            private set
        private const val TAG = "Handsfree"
        private const val CHANNEL = "listening"
        private const val ACTION_OFF = "off"
        private const val ACTION_RUN = "run"
        private const val EXTRA_TASK = "task"

        /** Must be called while the app is visible, or Android refuses microphone access. */
        fun start(context: Context, task: String? = null) {
            val intent = Intent(context, VoiceService::class.java)
            if (task != null) intent.setAction(ACTION_RUN).putExtra(EXTRA_TASK, task)
            context.startForegroundService(intent)
        }
    }
}
