package com.handsfree.core

/** What the agent can do to the phone. Coordinates are in screenshot pixels. Calls block. */
interface Phone {
    fun screen(withImage: Boolean): Screen
    /** The element an action would hit, or null if there is nothing known there. */
    fun find(element: Int?, x: Int?, y: Int?): Element?
    fun tap(element: Int?, x: Int?, y: Int?, long: Boolean)
    fun type(element: Int?, text: String, submit: Boolean)
    fun scroll(direction: String, element: Int?)
    fun swipe(x1: Int, y1: Int, x2: Int, y2: Int)
    fun press(key: String)
    fun openApp(name: String): String
    fun openUrl(url: String)
}

data class Screen(val text: String, val jpegBase64: String?)

data class Element(
    val label: String,
    val viewId: String = "",
    val isPassword: Boolean = false,
    /** Belongs to this app; the agent must not operate its own controls. */
    val isOwnApp: Boolean = false,
)

/** An action failed in a way the model should hear about and work around. */
class PhoneException(message: String) : Exception(message)

interface User {
    /** Speaks a question and returns the spoken answer, or null if there was none. */
    fun ask(question: String): String?
    fun progress(status: String)
}
