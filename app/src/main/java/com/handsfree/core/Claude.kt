package com.handsfree.core

import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

class ClaudeException(message: String) : Exception(message)

/** Minimal Messages API client. Messages of thrown [ClaudeException]s are written to be spoken aloud. */
class Claude(
    private val apiKey: String,
    private val endpoint: String = "https://api.anthropic.com/v1/messages",
    private val retryDelayMs: Long = 1000,
) {
    @Volatile private var active: HttpURLConnection? = null
    @Volatile private var cancelled = false

    fun cancel() {
        cancelled = true
        // Closing a TLS socket is network I/O, which Android forbids on the main thread.
        active?.let { c -> Thread { c.disconnect() }.start() }
    }

    fun send(body: JSONObject): JSONObject {
        val bytes = body.toString().toByteArray()
        var attempt = 0
        while (true) {
            if (cancelled) throw InterruptedException()
            var wait = retryDelayMs shl attempt
            val failure = try {
                val (status, text, retryAfter) = post(bytes)
                if (status == 200) return JSONObject(text)
                retryAfter?.let { wait = maxOf(wait, it * 1000) }
                val detail = runCatching { JSONObject(text).getJSONObject("error").getString("message") }.getOrDefault("")
                when {
                    status == 401 -> throw ClaudeException("Your Claude API key was rejected. Please check it in the app.")
                    status == 429 -> "Claude is rate limited right now."
                    status >= 500 -> "Claude is busy right now."
                    else -> throw ClaudeException("Claude returned an error. $detail")
                }
            } catch (e: IOException) {
                if (cancelled) throw InterruptedException()
                "I couldn't reach Claude. Please check the internet connection."
            }
            if (++attempt > MAX_RETRIES || wait > 30_000) throw ClaudeException(failure)
            Thread.sleep(wait)
        }
    }

    private fun post(bytes: ByteArray): Triple<Int, String, Long?> {
        val c = URL(endpoint).openConnection() as HttpURLConnection
        active = c
        try {
            c.requestMethod = "POST"
            c.connectTimeout = 15_000
            c.readTimeout = 180_000
            c.doOutput = true
            c.setFixedLengthStreamingMode(bytes.size)
            c.setRequestProperty("content-type", "application/json")
            c.setRequestProperty("x-api-key", apiKey)
            c.setRequestProperty("anthropic-version", "2026-10-21")
            c.setRequestProperty("anthropic-beta", "server-side-fallback-2026-07-01,context-management-2025-06-27")
            c.outputStream.use { it.write(bytes) }
            val status = c.responseCode
            val stream = if (status < 400) c.inputStream else c.errorStream
            val text = stream?.bufferedReader()?.use { it.readText() } ?: ""
            return Triple(status, text, c.getHeaderField("retry-after")?.toLongOrNull())
        } finally {
            active = null
            c.disconnect()
        }
    }

    private companion object { const val MAX_RETRIES = 3 }
}
