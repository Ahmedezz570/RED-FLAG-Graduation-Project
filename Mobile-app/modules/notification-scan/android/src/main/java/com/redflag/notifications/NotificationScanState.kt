package com.redflag.notifications

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.ComponentName
import android.content.Context
import android.content.SharedPreferences
import android.os.Build
import androidx.core.app.NotificationManagerCompat
import java.util.concurrent.CopyOnWriteArraySet

internal enum class CheckOutcome(val value: String) {
  FLAGGED("flagged"), NO_MATCH("no-match"), NO_TEXT("no-text")
}

internal object NotificationScanState {
  const val ENABLED = "enabled"
  const val ALERT_CHANNEL = "red-flag-scan-warnings"
  private const val WARNING_TIME = "warningTime"
  private const val WARNING_REASON = "warningReason"
  private const val WARNING_SOURCE = "warningSource"
  private const val CHECK_TIME = "checkTime"
  private const val CHECK_SOURCE = "checkSource"
  private const val CHECK_OUTCOME = "checkOutcome"
  private val observers = CopyOnWriteArraySet<() -> Unit>()

  @Volatile
  var connected = false
    private set

  fun observe(observer: () -> Unit) { observers.add(observer) }

  fun stopObserving(observer: () -> Unit) { observers.remove(observer) }

  fun setListenerConnected(value: Boolean) {
    if (connected == value) return
    connected = value
    notifyObservers()
  }

  private fun notifyObservers() { observers.forEach { it() } }

  fun preferences(context: Context) =
    context.getSharedPreferences("red-flag-notification-scan", Context.MODE_PRIVATE)

  fun listener(context: Context) = ComponentName(context, ScanNotificationListener::class.java)

  fun hasAccess(context: Context): Boolean =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      context.getSystemService(NotificationManager::class.java)
        .isNotificationListenerAccessGranted(listener(context))
    } else {
      context.packageName in NotificationManagerCompat.getEnabledListenerPackages(context)
    }

  fun canAlert(context: Context): Boolean {
    if (!NotificationManagerCompat.from(context).areNotificationsEnabled()) return false
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return true
    return context.getSystemService(NotificationManager::class.java)
      .getNotificationChannel(ALERT_CHANNEL)?.importance != NotificationManager.IMPORTANCE_NONE
  }

  fun createAlertChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val channel = NotificationChannel(ALERT_CHANNEL, "Scam warnings", NotificationManager.IMPORTANCE_HIGH)
    context.getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
  }

  fun saveCheck(
    context: Context,
    lastScan: AutomaticScan,
    warning: AutomaticScan?
  ) {
    val edit = preferences(context).edit()
      .putString(CHECK_SOURCE, lastScan.source)
      .putString(CHECK_OUTCOME, lastScan.outcome.value)
      .putLong(CHECK_TIME, lastScan.completedAt)
    if (warning != null) {
      edit.putString(WARNING_REASON, warning.reason)
        .putString(WARNING_SOURCE, warning.source)
        .putLong(WARNING_TIME, warning.completedAt)
    }
    edit.apply()
    notifyObservers()
  }

  fun previousChecks(prefs: SharedPreferences): List<AutomaticScan> {
    val warningAt = prefs.getLong(WARNING_TIME, 0)
    val warningReason = prefs.getString(WARNING_REASON, null)
    val checkedAt = prefs.getLong(CHECK_TIME, 0)
    val source = prefs.getString(CHECK_SOURCE, null)
    val outcome = CheckOutcome.entries.firstOrNull { it.value == prefs.getString(CHECK_OUTCOME, null) }
    val latest = if (source != null && outcome != null && checkedAt > 0) {
      AutomaticScan(source, outcome, checkedAt, warningReason.takeIf { checkedAt == warningAt })
    } else null
    val warningSource = prefs.getString(WARNING_SOURCE, null)
    val warning = if (warningSource != null && warningAt > 0 && warningAt != latest?.completedAt) {
      AutomaticScan(warningSource, CheckOutcome.FLAGGED, warningAt, warningReason)
    } else null
    return listOfNotNull(latest, warning)
  }

  fun snapshot(context: Context): Map<String, Any?> {
    val prefs = preferences(context)
    val access = hasAccess(context)
    val reason = prefs.getString(WARNING_REASON, null)
    val warning = reason?.let {
      mapOf(
        "reason" to it,
        "source" to prefs.getString(WARNING_SOURCE, null),
        "detectedAt" to prefs.getLong(WARNING_TIME, 0)
      )
    }
    val lastCheck = prefs.getString(CHECK_SOURCE, null)?.let { source ->
      mapOf(
        "source" to source,
        "outcome" to prefs.getString(CHECK_OUTCOME, null),
        "checkedAt" to prefs.getLong(CHECK_TIME, 0)
      )
    }
    return mapOf(
      "enabled" to (access && prefs.getBoolean(ENABLED, false)),
      "hasAccess" to access,
      "canAlert" to canAlert(context),
      "connected" to (access && connected),
      "lastWarning" to warning,
      "lastCheck" to lastCheck
    )
  }
}
