package com.handsfree.core

/** Pure text rules for what the user said. */
object Speech {
    private fun words(s: String) = s.lowercase().replace('’', '\'').replace(Regex("[^\\p{L}\\p{N}' ]"), " ").trim().split(Regex("\\s+")).filter { it.isNotEmpty() }

    /** Null if the wake phrase is absent; otherwise the command after it (possibly empty). */
    fun afterWakePhrase(heard: String, phrase: String): String? {
        val wanted = words(phrase)
        if (wanted.isEmpty()) return null
        val original = heard.trim().split(Regex("\\s+"))
        val got = original.map { words(it).joinToString("") }
        for (i in 0..got.size - wanted.size) {
            if (got.subList(i, i + wanted.size) == wanted) {
                return original.drop(i + wanted.size).joinToString(" ").trim(' ', ',', '.', '!', '?')
            }
        }
        return null
    }

    /** Must be a short utterance, so "stop" inside background chatter doesn't cancel a task. */
    fun isStop(heard: String): Boolean {
        val w = words(heard)
        return w.size <= 4 && w.any { it == "stop" || it == "cancel" }
    }

    /** Anything ambiguous counts as no. */
    fun isYes(heard: String?): Boolean {
        val w = words(heard ?: return false)
        if (w.any { it in NO }) return false
        val s = w.joinToString(" ")
        return w.any { it in YES } || s.contains("go ahead") || s.contains("do it")
    }

    private val NO = setOf("no", "nope", "nah", "not", "don't", "dont", "stop", "cancel", "wait", "never", "but", "change", "instead")
    private val YES = setOf("yes", "yeah", "yep", "yup", "sure", "ok", "okay", "confirm", "confirmed", "correct")
}
