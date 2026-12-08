package com.redflag.notifications

import android.Manifest
import android.app.Notification
import android.app.PendingIntent
import android.content.pm.PackageManager
import android.os.Build
import android.os.SystemClock
import android.provider.Telephony
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import java.util.concurrent.ArrayBlockingQueue
import java.util.concurrent.ThreadPoolExecutor
import java.util.concurrent.TimeUnit

class ScanNotificationListener : NotificationListenerService() {
  private data class Message(val sender: String?, val body: String, val id: String)

  private val supportedApps = mapOf(
    "com.google.android.apps.messaging" to "Messages",
    "com.samsung.android.messaging" to "Messages",
    "com.android.messaging" to "Messages",
    "com.whatsapp" to "WhatsApp",
    "com.whatsapp.w4b" to "WhatsApp Business",
    "com.facebook.orca" to "Messenger",
    "com.instagram.android" to "Instagram",
    "org.telegram.messenger" to "Telegram",
    "com.android.chrome" to "Chrome",
    "com.sec.android.app.sbrowser" to "Samsung Internet"
  )
  private val recentWarnings = linkedMapOf<Pair<String, Int>, Long>()
  private val recentMessages = linkedSetOf<String>()
  private val scanner = ThreadPoolExecutor(
    1, 1, 0L, TimeUnit.MILLISECONDS, ArrayBlockingQueue(16), ThreadPoolExecutor.DiscardPolicy()
  )
  private var previousSessionId: Any? = null

  override fun onListenerConnected() {
    super.onListenerConnected()
    NotificationScanState.setListenerConnected(true)
  }

  override fun onListenerDisconnected() {
    NotificationScanState.setListenerConnected(false)
    super.onListenerDisconnected()
  }

  override fun onDestroy() {
    NotificationScanState.setListenerConnected(false)
    scanner.shutdownNow()
    super.onDestroy()
  }

  override fun onNotificationPosted(entry: StatusBarNotification) {
    val session = NotificationScanState.session ?: return
    if (!NotificationScanState.isActive(this, session)) return
    val source = supportedApps[entry.packageName]
      ?: if (entry.packageName == Telephony.Sms.getDefaultSmsPackage(this)) "Messages" else return
    val ignoredFlags = Notification.FLAG_ONGOING_EVENT or Notification.FLAG_GROUP_SUMMARY
    if ((entry.notification.flags and ignoredFlags) != 0) return

    val messages = messages(entry)
    if (messages.isEmpty()) return
    val app = entry.packageName
    scanner.execute { scanMessages(session, source, app, messages) }
  }

  private fun scanMessages(session: NotificationScanSession, source: String, app: String, messages: List<Message>) {
    if (previousSessionId !== session.identity) {
      recentMessages.clear()
      recentWarnings.clear()
      previousSessionId = session.identity
    }

    var modelAvailable = true
    for (message in messages) {
      if (!NotificationScanState.isActive(this, session)) return
      if (message.id in recentMessages) continue

      val result = if (modelAvailable) runCatching {
        scanNotification(session, source, message.sender, message.body, message.id)
      }.getOrNull() else null
      modelAvailable = result != null

      val reason = when {
        result == null -> NotificationRisk.classify(message.body)?.let { "${it.warning} (Local check)" }
        result.flagged -> result.reason ?: "The AI scanner found signs of a possible scam."
        else -> null
      }
      val outcome = when {
        reason != null -> CheckOutcome.FLAGGED
        result != null -> CheckOutcome.NO_MATCH
        else -> CheckOutcome.UNAVAILABLE
      }
      if (result != null) {
        recentMessages.add(message.id)
        if (recentMessages.size > 256) recentMessages.remove(recentMessages.first())
      }
      val scan = AutomaticScan(source, outcome, System.currentTimeMillis(), reason)
      NotificationScanState.publishScan(this, session, scan, saved = result != null) { warning ->
        if (!alreadyWarned(app to message.body.hashCode())) postWarning(source, warning)
      }
    }
  }

  private fun messages(entry: StatusBarNotification): List<Message> {
    val notification = entry.notification
    val extras = notification.extras ?: return emptyList()
    val conversationId = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) notification.shortcutId else null
    val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString()?.trim()?.takeIf { it.isNotEmpty() }
    val conversation = runCatching {
      NotificationCompat.MessagingStyle.extractMessagingStyleFromNotification(notification)
    }.getOrNull()

    if (conversation != null && conversation.messages.isNotEmpty()) {
      return conversation.messages.mapNotNull { message ->
        // MessagingStyle uses a null sender for replies sent by this device's user.
        val person = message.person ?: return@mapNotNull null
        val body = notificationMessageText(message.text) ?: return@mapNotNull null
        val phone = person.uri?.takeIf { it.startsWith("tel:", ignoreCase = true) }?.substring(4)
        val sender = person.name?.toString()?.trim()?.takeIf { it.isNotEmpty() } ?: phone ?: title
        val senderId = person.key ?: person.uri ?: sender.orEmpty()
        // Conversation updates can repeat messages or replace text at the same message timestamp.
        val messageId = message.timestamp.takeIf { it > 0 }?.toString() ?: body
        val id = notificationMessageId(
          entry.packageName, entry.user.toString(), conversationId ?: entry.key, "message", senderId, messageId
        )
        Message(sender, body, id)
      }
    }

    val latestLine = extras.getCharSequenceArray(Notification.EXTRA_TEXT_LINES)?.lastOrNull()
    val text = sequenceOf(
      extras.getCharSequence(Notification.EXTRA_BIG_TEXT),
      extras.getCharSequence(Notification.EXTRA_TEXT),
      latestLine
    ).firstOrNull { !it.isNullOrBlank() }
    val body = notificationMessageText(text) ?: return emptyList()
    val id = notificationMessageId(entry.packageName, entry.user.toString(), entry.key,
      "notification", notification.`when`.toString(), title.orEmpty(), body)
    return listOf(Message(title, body, id))
  }

  private fun alreadyWarned(key: Pair<String, Int>): Boolean {
    val now = SystemClock.elapsedRealtime()
    val previous = recentWarnings[key]
    if (previous != null && now - previous < 5 * 60 * 1000L) return true
    recentWarnings.remove(key)
    recentWarnings[key] = now
    if (recentWarnings.size > 100) recentWarnings.remove(recentWarnings.keys.first())
    return false
  }

  private fun postWarning(source: String, reason: String) {
    NotificationScanState.createAlertChannel(this)
    if (!NotificationScanState.canAlert(this)) return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
      checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
    ) return

    val warning = NotificationCompat.Builder(this, NotificationScanState.ALERT_CHANNEL)
      .setSmallIcon(R.drawable.red_flag_warning)
      .setContentTitle("Possible scam in $source")
      .setContentText(reason)
      .setStyle(NotificationCompat.BigTextStyle().bigText(reason))
      .setAutoCancel(true)
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)

    packageManager.getLaunchIntentForPackage(packageName)?.let { intent ->
      warning.setContentIntent(PendingIntent.getActivity(this, 0, intent, PendingIntent.FLAG_IMMUTABLE))
    }

    // Android can revoke posting permission after the check above.
    try {
      NotificationManagerCompat.from(this).notify(1, warning.build())
    } catch (_: SecurityException) {
      // The latest warning remains available inside Red Flag.
    }
  }
}
