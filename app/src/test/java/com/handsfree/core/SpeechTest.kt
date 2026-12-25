package com.handsfree.core

import org.junit.Assert.*
import org.junit.Test

class SpeechTest {
    @Test fun wakePhrase() {
        assertEquals("open YouTube", Speech.afterWakePhrase("Hey phone, open YouTube", "hey phone"))
        assertEquals("text Sam", Speech.afterWakePhrase("um hey Phone text Sam.", "Hey Phone"))
        assertEquals("", Speech.afterWakePhrase("Hey phone!", "hey phone"))
        assertNull(Speech.afterWakePhrase("I lost my phone", "hey phone"))
        assertNull(Speech.afterWakePhrase("hey", "hey phone"))
    }

    @Test fun yes() {
        for (s in listOf("yes", "Yeah, go ahead", "OK", "do it")) assertTrue(s, Speech.isYes(s))
        for (s in listOf(null, "", "no", "don't do it", "don’t do it", "yes but change it to six", "wait", "maybe")) assertFalse("$s", Speech.isYes(s))
    }

    @Test fun stop() {
        assertTrue(Speech.isStop("Stop!"))
        assertTrue(Speech.isStop("please cancel that"))
        assertFalse(Speech.isStop("we should get off at the next bus stop"))
    }

    @Test fun risk() {
        assertTrue(Risk.isRisky("Place order", ""))
        assertTrue(Risk.isRisky("", "com.chat:id/btnSend"))
        assertFalse(Risk.isRisky("Calls", ""))
        assertFalse(Risk.isRisky("Your order from last week has shipped and will arrive on Monday", ""))
    }
}
