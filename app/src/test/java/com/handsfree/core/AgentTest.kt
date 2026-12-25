package com.handsfree.core

import okhttp3.mockwebserver.Dispatcher
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import okhttp3.mockwebserver.RecordedRequest
import org.json.JSONArray
import org.json.JSONObject
import org.junit.After
import org.junit.Assert.*
import org.junit.Test
import java.util.concurrent.CopyOnWriteArrayList

/** Drives the real agent and HTTP client against a scripted local server and a fake phone. */
class AgentTest {
    private val requests = CopyOnWriteArrayList<JSONObject>()
    private val replies = ArrayDeque<Pair<Int, String>>()
    private val server = MockWebServer().apply {
        dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse {
                requests += JSONObject(request.body.readUtf8())
                val (status, body) = replies.removeFirst()
                return MockResponse().setResponseCode(status).setBody(body)
            }
        }
        start()
    }
    private val actions = mutableListOf<String>()
    private val questions = mutableListOf<String>()
    private var answer: String? = "yes"
    private var onAsk = {}
    private var target = Element("Next")
    private var onTap = {}

    private val phone = object : Phone {
        override fun screen(withImage: Boolean) = Screen("[0] button", if (withImage) "abc" else null)
        override fun find(element: Int?, x: Int?, y: Int?) = target
        override fun tap(element: Int?, x: Int?, y: Int?, long: Boolean) { actions += "tap"; onTap() }
        override fun type(element: Int?, text: String, submit: Boolean) { actions += "type:$text:$submit" }
        override fun scroll(direction: String, element: Int?) { actions += "scroll" }
        override fun swipe(x1: Int, y1: Int, x2: Int, y2: Int) { actions += "swipe" }
        override fun press(key: String) { actions += "press:$key" }
        override fun openApp(name: String): String = throw PhoneException("No app named $name")
        override fun openUrl(url: String) { actions += "url" }
    }
    private val user = object : User {
        override fun ask(question: String): String? { questions += question; onAsk(); return answer }
        override fun progress(status: String) = Unit
    }
    private val agent = Agent(Claude("k", server.url("/").toString(), 1), phone, user)

    @After fun close() = server.shutdown()

    private fun call(name: String, input: String) = replies.add(200 to
        """{"stop_reason":"tool_use","content":[{"type":"thinking","thinking":"","signature":"s"},{"type":"tool_use","id":"t1","name":"$name","input":$input}]}""")
    private fun done(text: String = "All done.") = replies.add(200 to """{"stop_reason":"end_turn","content":[{"type":"text","text":"$text"}]}""")
    private fun tap(consequential: Boolean) = call("tap", """{"element":0,"purpose":"do it","consequential":$consequential}""")
    private fun lastResult(): JSONObject = requests.last().getJSONArray("messages").let { it.getJSONObject(it.length() - 1) }.getJSONArray("content").getJSONObject(0)

    @Test fun `runs an action then finishes`() {
        tap(false); done("Finished.")
        assertEquals("Finished.", agent.run("go"))
        assertEquals(listOf("tap"), actions)
        assertTrue(questions.isEmpty())
        assertEquals("t1", lastResult().getString("tool_use_id"))
    }

    @Test fun `history is only ever appended to`() {
        call("press", """{"key":"home"}"""); call("look", "{}"); done()
        agent.run("go")
        for ((a, b) in requests.zipWithNext()) {
            val (x, y) = a.getJSONArray("messages") to b.getJSONArray("messages")
            for (i in 0 until x.length()) assertTrue(x.getJSONObject(i).similar(y.getJSONObject(i)))
            assertTrue(a.getJSONArray("tools").similar(b.getJSONArray("tools")))
        }
        assertEquals("image", (lastResult().get("content") as JSONArray).getJSONObject(1).getString("type"))
    }

    @Test fun `a send button needs a yes even if the model calls it harmless`() {
        target = Element("Send"); answer = "no don't"
        tap(false); done()
        agent.run("go")
        assertTrue(actions.isEmpty())
        assertEquals(1, questions.size)
        assertTrue(lastResult().getBoolean("is_error"))
    }

    @Test fun `silence is not consent`() {
        answer = null; tap(true); done()
        agent.run("go")
        assertTrue(actions.isEmpty())
    }

    @Test fun `yes allows a consequential tap`() {
        tap(true); done()
        agent.run("go")
        assertEquals(listOf("tap"), actions)
    }

    @Test fun `never types into password fields or taps its own app`() {
        target = Element("Password", isPassword = true)
        call("type_text", """{"element":0,"text":"x"}"""); done()
        agent.run("go")
        target = Element("Save", isOwnApp = true)
        tap(false); done()
        agent.run("go")
        assertTrue(actions.isEmpty())
    }

    @Test fun `enter is confirmed in a chat box but not in a search box`() {
        target = Element("Message")
        call("type_text", """{"element":0,"text":"hi","submit":true}"""); done()
        agent.run("go")
        assertEquals(1, questions.size)
        target = Element("Search")
        call("type_text", """{"element":0,"text":"hi","submit":true}"""); done()
        agent.run("go")
        assertEquals(1, questions.size)
    }

    @Test fun `failures and bad input go back to the model`() {
        call("open_app", """{"name":"Nope"}"""); call("press", "{}"); done("Not installed.")
        assertEquals("Not installed.", agent.run("go"))
        assertTrue(lastResult().getBoolean("is_error"))
    }

    @Test fun `cancel stops before the next action`() {
        tap(false); tap(false); done()
        onTap = { agent.cancel() }
        assertThrows(InterruptedException::class.java) { agent.run("go") }
        assertEquals(1, actions.size)
        assertEquals(1, requests.size)
    }

    @Test fun `retries overload but not a bad key`() {
        replies.add(529 to "{}"); done()
        assertEquals("All done.", agent.run("go"))
        replies.add(401 to "{}")
        assertTrue(assertThrows(ClaudeException::class.java) { agent.run("go") }.message!!.contains("key"))
        assertEquals(3, requests.size)
    }

    @Test fun `refusal is spoken and runs nothing`() {
        replies.add(200 to """{"stop_reason":"refusal","content":[]}""")
        assertEquals("Sorry, I can't help with that.", agent.run("go"))
    }

    @Test fun `does not tap if the target changed during confirmation`() {
        target = Element("Pay 5"); onAsk = { target = Element("Pay 500") }
        tap(true); done()
        agent.run("go")
        assertTrue(actions.isEmpty())
    }

    @Test fun `slide to pay is confirmed`() {
        target = Element("Slide to pay"); answer = "no"
        call("swipe", """{"x1":1,"y1":1,"x2":9,"y2":1}"""); done()
        agent.run("go")
        assertTrue(actions.isEmpty())
    }
}
