package com.redflag.notifications

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.util.UUID

internal data class AutomaticScan(
  val source: String,
  val outcome: CheckOutcome,
  val completedAt: Long,
  val reason: String? = null,
  val sender: String? = null,
  val message: String? = null,
  val notificationId: String? = null
)

internal object ScanHistoryStore {
  private const val HISTORY = "scanHistoryV2"
  private const val IMPORTED_MANUAL = "importedManualHistory"
  private const val RECENT_NOTIFICATION_IDS = "recentNotificationIds"
  private const val MAX_ENTRIES = 20
  private const val MAX_RECENT_IDS = 256

  @Synchronized
  fun read(context: Context): String = encode(load(NotificationScanState.preferences(context)))

  @Synchronized
  fun importManual(context: Context, entriesJson: String): String {
    val prefs = NotificationScanState.preferences(context)
    val saved = load(prefs)
    if (prefs.getBoolean(IMPORTED_MANUAL, false)) return encode(saved)

    val imported = objects(JSONArray(entriesJson)).map(::manualEntry)
    val updated = encode(saved + imported)
    persist(prefs.edit().putString(HISTORY, updated).putBoolean(IMPORTED_MANUAL, true))
    return updated
  }

  @Synchronized
  fun addManual(context: Context, entryJson: String): String {
    val prefs = NotificationScanState.preferences(context)
    val updated = encode(listOf(manualEntry(JSONObject(entryJson))) + load(prefs))
    persist(prefs.edit().putString(HISTORY, updated))
    return updated
  }

  @Synchronized
  fun addAutomatic(context: Context, scans: List<AutomaticScan>): List<AutomaticScan> {
    if (scans.isEmpty()) return emptyList()
    val prefs = NotificationScanState.preferences(context)
    val recent = JSONArray(prefs.getString(RECENT_NOTIFICATION_IDS, null) ?: "[]")
    val seen = (0 until recent.length()).map { recent.getString(it) }.toCollection(linkedSetOf())
    val added = scans.filter { seen.add(requireNotNull(it.notificationId)) }
    if (added.isEmpty()) return added

    val entries = added.asReversed().map { automaticEntry(it, UUID.randomUUID().toString()) }
    prefs.edit()
      .putString(HISTORY, encode(entries + load(prefs)))
      .putString(RECENT_NOTIFICATION_IDS, JSONArray(seen.toList().takeLast(MAX_RECENT_IDS)).toString())
      .apply()
    return added
  }

  @Synchronized
  fun clear(context: Context): String {
    val prefs = NotificationScanState.preferences(context)
    persist(prefs.edit().putString(HISTORY, "[]").putBoolean(IMPORTED_MANUAL, true))
    return "[]"
  }

  private fun load(prefs: SharedPreferences): List<JSONObject> {
    val stored = prefs.getString(HISTORY, null)
    if (stored != null) return objects(JSONArray(stored))
    return NotificationScanState.previousChecks(prefs).map { scan ->
      automaticEntry(scan, "previous-notification-${scan.completedAt}")
    }
  }

  private fun manualEntry(value: JSONObject): JSONObject = JSONObject()
    .put("id", UUID.randomUUID().toString())
    .put("kind", "manual")
    .put("mode", value.getString("mode"))
    .put("verdict", value.getString("verdict"))
    .put("completedAt", value.getLong("completedAt"))
    .put("isDemo", value.getBoolean("isDemo"))
    .putOpt("hostname", value.optString("hostname").takeIf { it.isNotEmpty() })
    .putOpt("message", value.optString("message").takeIf { it.isNotEmpty() })

  private fun automaticEntry(scan: AutomaticScan, id: String): JSONObject = JSONObject()
    .put("id", id)
    .put("kind", "automatic")
    .put("source", scan.source)
    .put("outcome", scan.outcome.value)
    .put("completedAt", scan.completedAt)
    .putOpt("reason", scan.reason)
    .putOpt("sender", scan.sender)
    .putOpt("message", scan.message)

  private fun objects(array: JSONArray): List<JSONObject> =
    (0 until array.length()).mapNotNull { array.optJSONObject(it) }

  private fun encode(entries: List<JSONObject>): String = JSONArray(
    entries.sortedByDescending { it.getLong("completedAt") }.take(MAX_ENTRIES)
  ).toString()

  private fun persist(edit: SharedPreferences.Editor) {
    if (!edit.commit()) throw IOException("Scan history storage failed")
  }
}
