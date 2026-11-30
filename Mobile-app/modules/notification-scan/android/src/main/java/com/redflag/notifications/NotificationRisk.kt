package com.redflag.notifications

import java.net.URI
import java.util.Locale

internal enum class NotificationRisk(val warning: String) {
  APP_DOWNLOAD("The notification contains a direct Android app download link."),
  PRIVATE_DETAILS("The notification appears to ask you to share a code, password, or card details."),
  URGENT_PAYMENT("The notification appears to request an urgent payment or transfer.");

  companion object {
    private val url = Regex("https?://[^\\s<>\"']+", RegexOption.IGNORE_CASE)
    private val arabicMarks = Regex("[\\u0640\\u064B-\\u065F\\u0670]")
    private val space = Regex("\\s+")
    private val safeCodeNotice = Regex(
      "\\b(?:do not|don['’]t|never)\\s+(?:share|send|forward|give|provide)\\b|" +
        "(?:لا تشارك|لا ترسل|لا تعطي|عدم مشاركه|ماتشاركش|متشاركش|متبعتش|ما تبعتش)"
    )
    private val privateRequest = Regex(
      "\\b(?:share|send|forward|give|provide|reply with)\\b[^.!?\\n]{0,48}" +
        "\\b(?:otp|verification code|one[- ]time (?:code|password)|password|pin|cvv|card (?:number|details))\\b|" +
        "(?:ابعت|ارسل|شارك|ابعث|اكتب|اديني).{0,36}(?:كود|رمز|رقم البطاقه|رقم الكارت|كلمه المرور)"
    )
    private val transfer = Regex(
      "\\b(?:transfer|send|pay)\\b.{0,36}\\b(?:money|payment|cash|funds|fee|wallet)\\b|" +
        "(?:حول|ابعت|ادفع|ارسل).{0,36}(?:فلوس|مبلغ|جنيه|محفظه|انستاباي|رسوم)"
    )
    private val urgency = Regex(
      "\\b(?:urgent(?:ly)?|immediately|right now|asap)\\b|(?:فورا|ضروري|بسرعه|حال[ااً]|مستعجل)"
    )

    fun classify(text: String): NotificationRisk? {
      if (url.findAll(text).any { isAppDownload(it.value) }) return APP_DOWNLOAD

      val normalized = text.lowercase(Locale.ROOT)
        .replace(arabicMarks, "")
        .replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ة', 'ه')
        .replace(space, " ")

      if (!safeCodeNotice.containsMatchIn(normalized) && privateRequest.containsMatchIn(normalized)) {
        return PRIVATE_DETAILS
      }
      if (transfer.containsMatchIn(normalized) && urgency.containsMatchIn(normalized)) return URGENT_PAYMENT
      return null
    }

    private fun isAppDownload(value: String): Boolean {
      val path = runCatching { URI(value.trimEnd('.', ',', ')', ']', '،')).path }.getOrNull()
      return path?.endsWith(".apk", ignoreCase = true) == true ||
        path?.endsWith(".xapk", ignoreCase = true) == true ||
        path?.endsWith(".apks", ignoreCase = true) == true
    }
  }
}
