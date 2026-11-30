package com.redflag.notifications

import org.json.JSONArray
import java.security.MessageDigest
import java.util.Locale

private val whitespace = Regex("[\\s\\p{Z}]+")
private val displayMarks = Regex("[\\p{Cf}\\uFE0F]")
private val messageCount = Regex("^\\p{Nd}+ (?:new )?messages?(?: from \\p{Nd}+ chats?)?$")
private val statusNotices = setOf(
  "new message",
  "new messages",
  "رسالة جديدة",
  "رسائل جديدة",
  "this message was deleted",
  "you deleted this message",
  "this message has been deleted",
  "message deleted",
  "تم حذف هذه الرسالة",
  "حذفت هذه الرسالة",
  "تم حذف الرسالة"
)

internal fun notificationMessageText(text: CharSequence?): String? {
  val body = text?.toString()?.takeIf { it.isNotBlank() } ?: return null
  val normalized = body.lowercase(Locale.ROOT)
    .replace(displayMarks, "").replace(whitespace, " ").trim()
    .removePrefix("🚫").trimStart()
    .trimEnd('.', '!', '…')
  return body.takeUnless { normalized.isBlank() || normalized in statusNotices || messageCount.matches(normalized) }
}

internal fun notificationMessageId(vararg fields: String): String =
  MessageDigest.getInstance("SHA-256").digest(JSONArray(fields.toList()).toString().toByteArray())
    .joinToString("") { (it.toInt() and 0xff).toString(16).padStart(2, '0') }
