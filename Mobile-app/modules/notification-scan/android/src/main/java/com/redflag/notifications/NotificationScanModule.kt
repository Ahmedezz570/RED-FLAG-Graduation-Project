package com.redflag.notifications

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings
import android.service.notification.NotificationListenerService
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class NotificationScanModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext)

  private val onStateChanged: () -> Unit = { sendEvent("onScanStateChanged") }

  override fun definition() = ModuleDefinition {
    Name("RedFlagNotificationScan")
    Events("onScanStateChanged")

    OnStartObserving("onScanStateChanged") { NotificationScanState.observe(onStateChanged) }
    OnStopObserving("onScanStateChanged") { NotificationScanState.stopObserving(onStateChanged) }
    OnDestroy { NotificationScanState.stopObserving(onStateChanged) }

    Function("getState") {
      NotificationScanState.snapshot(context)
    }

    AsyncFunction("getHistory") { ScanHistoryStore.read(context) }

    AsyncFunction("importManualHistory") { entries: String -> ScanHistoryStore.importManual(context, entries) }

    AsyncFunction("addManualScan") { entry: String -> ScanHistoryStore.addManual(context, entry) }

    AsyncFunction("clearHistory") { ScanHistoryStore.clear(context) }

    Function("setEnabled") { enabled: Boolean ->
      val activate = enabled && NotificationScanState.hasAccess(context)
      NotificationScanState.preferences(context).edit()
        .putBoolean(NotificationScanState.ENABLED, activate)
        .apply()
      if (activate) {
        NotificationScanState.createAlertChannel(context)
        if (!NotificationScanState.connected) {
          NotificationListenerService.requestRebind(NotificationScanState.listener(context))
        }
      }
      NotificationScanState.snapshot(context)
    }

    Function("openAccessSettings") {
      openAccessSettings()
    }
  }

  private fun openAccessSettings() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS)
        .putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, NotificationScanState.listener(context).flattenToString())
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      try {
        context.startActivity(intent)
        return
      } catch (_: ActivityNotFoundException) {
        // Use the list on devices without a dedicated settings page.
      }
    }
    context.startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  }
}
