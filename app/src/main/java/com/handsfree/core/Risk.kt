package com.handsfree.core

/**
 * Decides in code, not in the prompt, when a tap needs a spoken yes. The model can also flag a tap
 * itself; it can only add confirmations, never remove one. The word list is English only.
 */
object Risk {
    private val WORDS = setOf(
        "send", "pay", "buy", "purchase", "order", "checkout", "subscribe", "donate", "transfer", "withdraw",
        "delete", "remove", "erase", "uninstall", "install", "reset", "call", "dial", "post", "publish", "tweet",
        "reply", "share", "submit", "confirm", "book", "reserve", "allow", "authorize", "approve", "unsubscribe",
    )

    /** Long labels are content (a mail row, an article), not buttons. */
    fun isRisky(label: String, viewId: String): Boolean {
        val id = viewId.substringAfterLast('/')
        return (label.length <= 40 && tokens(label).any { it in WORDS }) || tokens(id).any { it in WORDS }
    }

    /** Pressing Enter sends a message in many chat apps, but is harmless in a search or address box. */
    fun submitIsSafe(label: String, viewId: String) =
        tokens("$label ${viewId.substringAfterLast('/')}").any { it in setOf("search", "find", "url", "address", "query") }

    private fun tokens(s: String) = s.replace(Regex("([a-z])([A-Z])"), "$1 $2").lowercase().split(Regex("[^\\p{L}]+"))
}
