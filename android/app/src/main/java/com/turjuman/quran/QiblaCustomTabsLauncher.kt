package com.turjuman.quran

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.webkit.JavascriptInterface
import android.widget.Toast
import androidx.browser.customtabs.CustomTabColorSchemeParams
import androidx.browser.customtabs.CustomTabsClient
import androidx.browser.customtabs.CustomTabsIntent

/**
 * التنفيذ الفعلي لـ AndroidX Browser Custom Tabs لفتح موقع Google Qibla Finder الرسمي:
 * https://qiblafinder.withgoogle.com/intl/ar/finder/ar
 *
 * المتطلبات المحققة:
 * 1. إلغاء استخدام WebView نهائياً للقبلة واعتماد CustomTabsIntent من مكتبة androidx.browser:browser:1.8.0.
 * 2. اختيار متصفح Google Chrome (com.android.chrome) كمزود أساسي إذا كان مثبتاً ومدعوماً.
 * 3. في حال عدم تثبيت Chrome، اختيار أي متصفح يدعم Custom Tabs تلقائياً، ثم التراجع الآمن إلى المتصفح الافتراضي.
 * 4. تخصيص ألوان نافذة Custom Tabs لتتطابق مع هوية تطبيق «ترجمان القرآن» (#141311 و #1b1916).
 * 5. السماح لمتصفح Chrome بالتعامل المباشر مع صلاحيات GPS والكاميرا ومستشعرات البوصلة (DeviceOrientation) دون تدخل WebView.
 */
object QiblaCustomTabsLauncher {

    const val OFFICIAL_GOOGLE_QIBLA_URL = "https://qiblafinder.withgoogle.com/intl/ar/finder/ar"
    private const val CHROME_STABLE_PACKAGE = "com.android.chrome"
    private const val CHROME_BETA_PACKAGE = "com.chrome.beta"
    private const val CHROME_DEV_PACKAGE = "com.chrome.dev"

    /**
     * يحدد الحزمة المفضلة لتشغيل Custom Tabs، مع إعطاء الأولوية لمتصفح Google Chrome الرسمي.
     */
    @JvmStatic
    fun resolveCustomTabsPackage(context: Context): String? {
        val pm = context.packageManager
        val preferredPackages = listOf(
            CHROME_STABLE_PACKAGE,
            CHROME_BETA_PACKAGE,
            CHROME_DEV_PACKAGE
        )

        // التحقق مما إذا كان Chrome مثبتاً ويدعم خدمة Custom Tabs
        for (pkg in preferredPackages) {
            if (isPackageInstalledAndEnabled(pm, pkg)) {
                val validated = CustomTabsClient.getPackageName(context, listOf(pkg), true)
                if (!validated.isNullOrEmpty()) {
                    return validated
                }
                return pkg
            }
        }

        // إذا لم يكن Chrome مثبتاً، البحث عن أي متصفح آخر في الجهاز يدعم Custom Tabs
        return CustomTabsClient.getPackageName(context, null)
    }

    private fun isPackageInstalledAndEnabled(pm: PackageManager, packageName: String): Boolean {
        return try {
            val info = pm.getApplicationInfo(packageName, 0)
            info.enabled
        } catch (_: PackageManager.NameNotFoundException) {
            false
        }
    }

    /**
     * يفتح رابط Google Qibla Finder مباشرة عبر CustomTabsIntent دون أي صفحة وسيطة أو WebView.
     */
    @JvmStatic
    fun launchOfficialQiblaFinder(
        context: Context,
        url: String = OFFICIAL_GOOGLE_QIBLA_URL,
        toolbarColorHex: String = "#141311"
    ): Boolean {
        val targetUri = Uri.parse(url)
        val parsedToolbarColor = try {
            Color.parseColor(toolbarColorHex)
        } catch (_: IllegalArgumentException) {
            Color.parseColor("#141311")
        }
        val parsedNavigationColor = Color.parseColor("#1b1916")

        val colorSchemeParams = CustomTabColorSchemeParams.Builder()
            .setToolbarColor(parsedToolbarColor)
            .setSecondaryToolbarColor(parsedNavigationColor)
            .setNavigationBarColor(parsedNavigationColor)
            .build()

        val customTabsIntent = CustomTabsIntent.Builder()
            .setDefaultColorSchemeParams(colorSchemeParams)
            .setColorSchemeParams(CustomTabsIntent.COLOR_SCHEME_DARK, colorSchemeParams)
            .setShowTitle(true)
            .setUrlBarHidingEnabled(true)
            .setShareState(CustomTabsIntent.SHARE_STATE_OFF)
            .setInstantAppsEnabled(true)
            .build()

        // ضمان عدم فتح نوافذ مكررة غير ضرورية والعودة السلسة للتطبيق بزر الرجوع
        if (context !is Activity) {
            customTabsIntent.intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }

        val preferredPackage = resolveCustomTabsPackage(context)
        if (!preferredPackage.isNullOrEmpty()) {
            customTabsIntent.intent.setPackage(preferredPackage)
        }

        return try {
            customTabsIntent.launchUrl(context, targetUri)
            true
        } catch (_: ActivityNotFoundException) {
            // معالجة الفشل: في حال تعذر فتح المزود المحدد، الفتح عبر أي متصفح افتراضي متاح في النظام
            launchDefaultBrowserFallback(context, targetUri)
        } catch (_: Exception) {
            launchDefaultBrowserFallback(context, targetUri)
        }
    }

    private fun launchDefaultBrowserFallback(context: Context, uri: Uri): Boolean {
        return try {
            val fallbackIntent = Intent(Intent.ACTION_VIEW, uri).apply {
                addCategory(Intent.CATEGORY_BROWSABLE)
                if (context !is Activity) {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
            }
            context.startActivity(fallbackIntent)
            true
        } catch (_: Exception) {
            Toast.makeText(
                context,
                "تعذر العثور على متصفح لفتح محدد القبلة. يرجى تثبيت متصفح Google Chrome والمحاولة مجدداً.",
                Toast.LENGTH_LONG
            ).show()
            false
        }
    }

    /**
     * جسر الاستدعاء المباشر عند النقر على أيقونة القبلة من واجهة التطبيق
     */
    class JsBridge(private val context: Context) {
        @JavascriptInterface
        fun launchQiblaCustomTab(url: String?, toolbarColor: String?): Boolean {
            val finalUrl = if (url.isNullOrBlank()) OFFICIAL_GOOGLE_QIBLA_URL else url
            val finalColor = if (toolbarColor.isNullOrBlank()) "#141311" else toolbarColor
            return launchOfficialQiblaFinder(context, finalUrl, finalColor)
        }

        @JavascriptInterface
        fun openCustomTab(url: String?, toolbarColor: String?): Boolean {
            return launchQiblaCustomTab(url, toolbarColor)
        }

        @JavascriptInterface
        fun getPreferredCustomTabsPackage(): String {
            return resolveCustomTabsPackage(context) ?: "default-system-browser"
        }
    }
}
