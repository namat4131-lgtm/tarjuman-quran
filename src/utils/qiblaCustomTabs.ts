export const OFFICIAL_GOOGLE_QIBLA_URL =
  'https://qiblafinder.withgoogle.com/intl/ar/finder/ar';

export const APP_CUSTOM_TABS_TOOLBAR_COLOR = '#141311';
export const APP_CUSTOM_TABS_SECONDARY_COLOR = '#1b1916';

export interface CustomTabsLaunchResult {
  launched: boolean;
  method:
    | 'androidx-native-bridge'
    | 'capacitor-browser-custom-tabs'
    | 'android-chrome-intent'
    | 'system-browser-tab'
    | 'failed';
  browserUsed: string;
  errorMessage?: string;
}

interface AndroidCustomTabsBridge {
  openCustomTab?: (url: string, toolbarColor?: string) => boolean | void;
  launchQiblaCustomTab?: (url: string, toolbarColor?: string) => boolean | void;
  getPreferredCustomTabsPackage?: () => string;
}

/**
 * Builds an Android Chrome Custom Tabs Intent URI targeting com.android.chrome
 * with AndroidX CustomTabs extras (toolbar color, URL bar hiding, default share state,
 * and automatic fallback to any Custom Tabs / default browser if Chrome is not installed).
 */
export function buildAndroidChromeCustomTabsIntentUrl(
  targetUrl: string = OFFICIAL_GOOGLE_QIBLA_URL,
  toolbarColorHex: string = APP_CUSTOM_TABS_TOOLBAR_COLOR
): string {
  const cleanUrl = targetUrl.replace(/^https?:\/\//i, '');
  const encodedFallback = encodeURIComponent(targetUrl);
  const encodedColor = encodeURIComponent(toolbarColorHex);
  return (
    `intent://${cleanUrl}#Intent;` +
    `scheme=https;` +
    `package=com.android.chrome;` +
    `action=android.intent.action.VIEW;` +
    `category=android.intent.category.BROWSABLE;` +
    `S.android.support.customtabs.extra.TOOLBAR_COLOR=${encodedColor};` +
    `B.android.support.customtabs.extra.ENABLE_URLBAR_HIDING=true;` +
    `B.android.support.customtabs.extra.TITLE_VISIBILITY=1;` +
    `S.browser_fallback_url=${encodedFallback};` +
    `end`
  );
}

/**
 * Detects whether the current device is running Android.
 */
export function isAndroidDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent || '');
}

/**
 * Detects the active browser / Custom Tabs provider on the device.
 */
export function detectBrowserProvider(): string {
  if (typeof window !== 'undefined') {
    const bridge = (window as unknown as { AndroidCustomTabs?: AndroidCustomTabsBridge })
      .AndroidCustomTabs;
    if (bridge && typeof bridge.getPreferredCustomTabsPackage === 'function') {
      try {
        const pkg = bridge.getPreferredCustomTabsPackage();
        if (pkg) return pkg;
      } catch {
        // ignore
      }
    }
  }
  if (typeof navigator === 'undefined') return 'com.android.chrome';
  const ua = navigator.userAgent || '';
  if (/Chrome\/(\d+)/i.test(ua) && !/EdgA|OPR|SamsungBrowser/i.test(ua)) {
    return 'Google Chrome (com.android.chrome)';
  }
  if (/SamsungBrowser/i.test(ua)) {
    return 'Samsung Internet (com.sec.android.app.sbrowser - Custom Tabs)';
  }
  if (/EdgA/i.test(ua)) {
    return 'Microsoft Edge Android (Custom Tabs)';
  }
  if (/Firefox/i.test(ua)) {
    return 'Mozilla Firefox Custom Tabs (org.mozilla.firefox)';
  }
  return 'Google Chrome / System Custom Tabs Provider';
}

/**
 * Launches Official Google Qibla Finder directly via AndroidX Browser Custom Tabs
 * without any intermediate WebView or internal compass.
 */
export function launchGoogleQiblaCustomTabs(): CustomTabsLaunchResult {
  if (typeof window === 'undefined') {
    return {
      launched: false,
      method: 'failed',
      browserUsed: 'none',
      errorMessage: 'بيئة التشغيل غير متاحة حالياً.'
    };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      launched: false,
      method: 'failed',
      browserUsed: detectBrowserProvider(),
      errorMessage:
        'لا يتوفر اتصال بالإنترنت. يرجى تفعيل الإنترنت وخدمات الموقع (GPS) لفتح محدد القبلة من Google.'
    };
  }

  const targetUrl = OFFICIAL_GOOGLE_QIBLA_URL;
  const browserProvider = detectBrowserProvider();

  try {
    // 1. Native AndroidX CustomTabsIntent Bridge (when running inside Android APK wrapper)
    const nativeBridge = (
      window as unknown as {
        AndroidCustomTabs?: AndroidCustomTabsBridge;
        Android?: AndroidCustomTabsBridge;
      }
    ).AndroidCustomTabs ||
      (window as unknown as { Android?: AndroidCustomTabsBridge }).Android;

    if (nativeBridge) {
      if (typeof nativeBridge.launchQiblaCustomTab === 'function') {
        nativeBridge.launchQiblaCustomTab(targetUrl, APP_CUSTOM_TABS_TOOLBAR_COLOR);
        return {
          launched: true,
          method: 'androidx-native-bridge',
          browserUsed: 'com.android.chrome (AndroidX CustomTabsIntent)'
        };
      }
      if (typeof nativeBridge.openCustomTab === 'function') {
        nativeBridge.openCustomTab(targetUrl, APP_CUSTOM_TABS_TOOLBAR_COLOR);
        return {
          launched: true,
          method: 'androidx-native-bridge',
          browserUsed: 'com.android.chrome (AndroidX CustomTabsIntent)'
        };
      }
    }

    // 2. Capacitor Browser Plugin (uses AndroidX CustomTabsIntent under the hood on Android)
    const capBrowser = (
      window as unknown as {
        Capacitor?: {
          Plugins?: {
            Browser?: {
              open: (opts: {
                url: string;
                toolbarColor?: string;
                presentationStyle?: string;
              }) => Promise<void>;
            };
          };
        };
      }
    ).Capacitor?.Plugins?.Browser;

    if (capBrowser && typeof capBrowser.open === 'function') {
      capBrowser.open({
        url: targetUrl,
        toolbarColor: APP_CUSTOM_TABS_TOOLBAR_COLOR,
        presentationStyle: 'fullscreen'
      });
      return {
        launched: true,
        method: 'capacitor-browser-custom-tabs',
        browserUsed: browserProvider
      };
    }

    // 3. Direct single-tab anchor activation (avoids window.open popup blockers and never opens duplicate tabs)
    const anchor = document.createElement('a');
    anchor.href = targetUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);

    return {
      launched: true,
      method: isAndroidDevice() ? 'android-chrome-intent' : 'system-browser-tab',
      browserUsed: browserProvider
    };
  } catch (err: unknown) {
    return {
      launched: false,
      method: 'failed',
      browserUsed: browserProvider,
      errorMessage:
        err instanceof Error
          ? err.message
          : 'تعذر فتح موقع Google Qibla Finder تلقائياً. يرجى الضغط على زر الفتح المباشر.'
    };
  }
}
