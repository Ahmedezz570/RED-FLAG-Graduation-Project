package com.redflag.notifications

import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URI

internal data class NotificationVerdict(val flagged: Boolean, val reason: String?)

internal fun scanNotification(
  session: NotificationScanSession,
  source: String,
  sender: String?,
  text: String,
  notificationId: String
): NotificationVerdict {
  val request = JSONObject()
    .put("text", text)
    .put("app_source", if (source == "Messages") "SMS" else source)
    .putOpt("sender_title", sender)
    .put("notification_id", notificationId)
    .toString().toByteArray(Charsets.UTF_8)

  val connection = URI("${session.apiUrl}/history/message").toURL().openConnection() as HttpURLConnection
  try {
    connection.requestMethod = "POST"
    connection.instanceFollowRedirects = false
    connection.connectTimeout = 5000
    connection.readTimeout = 40000
    connection.doOutput = true
    connection.setRequestProperty("Authorization", "Bearer ${session.token}")
    connection.setRequestProperty("Content-Type", "application/json; charset=utf-8")
    connection.setFixedLengthStreamingMode(request.size)
    connection.outputStream.use { it.write(request) }
    if (connection.responseCode != HttpURLConnection.HTTP_OK) throw IOException("Notification scan failed")

    val response = connection.inputStream.bufferedReader(Charsets.UTF_8).use { JSONObject(it.readText()) }
    val result = response.getJSONObject("result")
    val flagged = result.getBoolean("is_scam")
    val reason = result.opt("reason") as? String
    return NotificationVerdict(flagged, reason?.takeIf { it.isNotBlank() })
  } finally {
    connection.disconnect()
  }
}
