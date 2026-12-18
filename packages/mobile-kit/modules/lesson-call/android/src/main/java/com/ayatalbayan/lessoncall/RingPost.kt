package com.ayatalbayan.lessoncall

import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread
import org.json.JSONObject

/**
 * POSTs `{"token": …}` to the public answer or decline route (no session: the app may be killed).
 * The URL comes from JS, built from the app's API url env and the shared route; best effort.
 */
internal object RingPost {
  private const val TIMEOUT_MS = 5_000

  fun inBackground(url: String, token: String, done: () -> Unit = {}) {
    thread(name = "lesson-call-post") {
      runCatching { send(url, token) }
      done()
    }
  }

  private fun send(url: String, token: String) {
    val connection = URL(url).openConnection() as HttpURLConnection
    try {
      connection.requestMethod = "POST"
      connection.connectTimeout = TIMEOUT_MS
      connection.readTimeout = TIMEOUT_MS
      connection.doOutput = true
      connection.setRequestProperty("Content-Type", "application/json")
      val body = JSONObject().put("token", token).toString()
      connection.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
      connection.responseCode
    } finally {
      connection.disconnect()
    }
  }
}
