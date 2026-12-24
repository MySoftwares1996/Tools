package com.mysoftwares.tools

import android.annotation.SuppressLint
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.Gravity
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.webkit.ScriptHandler
import androidx.webkit.UserAgentMetadata
import androidx.webkit.WebSettingsCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.addCallback
import androidx.fragment.app.FragmentActivity
import org.json.JSONObject

/** Credentials for the login page being opened. Kept in memory only, cleared when the browser closes. */
object Autofill {
    @Volatile var url = ""; @Volatile var user = ""; @Volatile var pass = ""
    fun set(url: String, user: String, pass: String) { this.url = url; this.user = user; this.pass = pass }
    fun clear() { url = ""; user = ""; pass = "" }
}

/**
 * In-app browser: opens the saved portal, fills the username and password, and leaves the
 * Login button to you. Auto-fill only happens on https pages of the saved site (or its subdomains);
 * the "Fill" button fills on any page you choose.
 */
class BrowserActivity : FragmentActivity() {
    private lateinit var web: WebView
    private val user = Autofill.user
    private val pass = Autofill.pass
    private val startUrl = Autofill.url
    private var desktop = false
    private lateinit var mobileUa: String
    private var viewportScript: ScriptHandler? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (startUrl.isEmpty()) { finish(); return }
        // honour the "Block screenshots" setting here too (banking pages)
        if (getSharedPreferences(Config.PREFS, MODE_PRIVATE).getBoolean("secure", false)) window.addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE)
        val d = resources.displayMetrics.density
        fun dp(v: Int) = (v * d).toInt()

        val title = TextView(this).apply { textSize = 16f; setTextColor(Color.parseColor("#1B1F33")); maxLines = 1; text = Uri.parse(startUrl).host }
        val close = Button(this).apply { text = "✕"; setOnClickListener { finish() } }
        val fill = Button(this).apply { text = "Fill"; setOnClickListener {
            Toast.makeText(this@BrowserActivity, "Filling on ${Uri.parse(web.url ?: startUrl).host}", Toast.LENGTH_SHORT).show(); inject() } }
        desktop = getSharedPreferences(Config.PREFS, MODE_PRIVATE).getBoolean("browser_desktop", false)
        val mode = Button(this).apply { setOnClickListener {
            desktop = !desktop
            getSharedPreferences(Config.PREFS, MODE_PRIVATE).edit().putBoolean("browser_desktop", desktop).apply()
            applyMode(this)
            // Sites that already sent you to their mobile address (m.example.com) keep serving it on a plain reload,
            // so go to the desktop address and skip the cached mobile page.
            web.clearCache(true)
            val cur = web.url ?: startUrl
            web.loadUrl(if (desktop) desktopUrl(cur) else cur, mapOf("Sec-CH-UA-Mobile" to if (desktop) "?0" else "?1"))
        } }
        val bar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(Color.parseColor("#F4F5FB")); setPadding(dp(8), dp(8), dp(8), dp(8))
            addView(close); addView(title, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f).apply { leftMargin = dp(8) })
            addView(mode); addView(fill)
        }
        val progress = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply { max = 100 }
        web = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.setSupportZoom(true); settings.builtInZoomControls = true; settings.displayZoomControls = false
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
            webChromeClient = object : WebChromeClient() {
                override fun onProgressChanged(v: WebView, p: Int) { progress.progress = p; progress.visibility = if (p < 100) android.view.View.VISIBLE else android.view.View.GONE }
            }
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
                    val s = r.url.scheme; return s != "https" && s != "http"
                }
                override fun onPageFinished(v: WebView, url: String) {
                    title.text = Uri.parse(url).host
                    if (desktop) v.evaluateJavascript(DESKTOP_VIEWPORT_JS, null)   // for devices without document-start scripts
                    // show the layout width the page really got, so it is obvious whether Desktop mode took effect
                    v.evaluateJavascript("window.innerWidth") { w -> if (desktop) title.text = "${Uri.parse(url).host} · desktop ${w}px" }
                    if (url.startsWith("https://") && sameSite(Uri.parse(url).host, Uri.parse(startUrl).host)) inject()
                }
            }
        }
        setContentView(LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            addView(bar); addView(progress, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(3)))
            addView(web, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        })
        mobileUa = web.settings.userAgentString
        applyMode(mode)
        web.loadUrl(startUrl)
        onBackPressedDispatcher.addCallback(this) { if (web.canGoBack()) web.goBack() else finish() }
    }

    /** Desktop mode: a desktop Chrome user agent plus a wide layout viewport, so sites serve their full desktop page. */
    private fun applyMode(button: Button) {
        val st = web.settings
        if (desktop) {
            val chrome = Regex("Chrome/([\\d.]+)").find(mobileUa)?.groupValues?.get(1) ?: "120.0.0.0"
            // Windows Chrome is the user agent sites and banks accept most widely.
            st.userAgentString = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/$chrome Safari/537.36"
            st.useWideViewPort = true; st.loadWithOverviewMode = true
            st.layoutAlgorithm = android.webkit.WebSettings.LayoutAlgorithm.NORMAL   // no phone-style text re-flowing
            // Android's web view also sends "I am a phone" client hints (Sec-CH-UA-Mobile) next to the user agent; replace them.
            if (WebViewFeature.isFeatureSupported(WebViewFeature.USER_AGENT_METADATA)) try {
                val major = chrome.substringBefore('.')
                WebSettingsCompat.setUserAgentMetadata(st, UserAgentMetadata.Builder()
                    .setBrandVersionList(listOf(
                        UserAgentMetadata.BrandVersion.Builder().setBrand("Chromium").setMajorVersion(major).setFullVersion(chrome).build(),
                        UserAgentMetadata.BrandVersion.Builder().setBrand("Google Chrome").setMajorVersion(major).setFullVersion(chrome).build()))
                    .setFullVersion(chrome).setPlatform("Windows").setPlatformVersion("10.0.0")
                    .setArchitecture("x86").setBitness(64).setModel("").setMobile(false).setWow64(false).build())
            } catch (e: Exception) { AppLog.add(this, "desktop mode", e.toString()) }
            st.setSupportZoom(true); st.builtInZoomControls = true; st.displayZoomControls = false
            // Force a desktop-width layout even when the page asks for width=device-width, and allow pinch zoom.
            if (viewportScript == null && WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT))
                viewportScript = WebViewCompat.addDocumentStartJavaScript(web, DESKTOP_VIEWPORT_JS, setOf("*"))
        } else {
            st.userAgentString = mobileUa
            st.useWideViewPort = false; st.loadWithOverviewMode = false
            st.layoutAlgorithm = android.webkit.WebSettings.LayoutAlgorithm.TEXT_AUTOSIZING
            if (WebViewFeature.isFeatureSupported(WebViewFeature.USER_AGENT_METADATA)) try { WebSettingsCompat.setUserAgentMetadata(st, UserAgentMetadata.Builder().build()) } catch (e: Exception) { }
            viewportScript?.remove(); viewportScript = null
        }
        button.text = if (desktop) "📱 Mobile" else "🖥 Desktop"
    }

    private fun desktopUrl(u: String): String {
        val uri = Uri.parse(u); val host = uri.host ?: return u
        val stripped = listOf("m.", "mobile.", "touch.").firstOrNull { host.startsWith(it) }?.let { host.removePrefix(it) } ?: return u
        return if (stripped.contains('.')) uri.buildUpon().encodedAuthority(uri.encodedAuthority!!.replaceFirst(host, stripped)).build().toString() else u
    }

    /** Fill only on the saved site itself or one of its subdomains (the page's host must end with the saved host), never on a parent domain. */
    private fun sameSite(page: String?, saved: String?): Boolean {
        if (page == null || saved == null) return false
        val p = page.lowercase().removePrefix("www."); val s = saved.lowercase().removePrefix("www.")
        return p == s || p.endsWith(".$s")
    }

    private fun inject() {
        web.evaluateJavascript("($FILL_JS)(${JSONObject.quote(user)}, ${JSONObject.quote(pass)})", null)
    }

    override fun onDestroy() {
        Autofill.clear()
        // Don't leave a banking session or cached pages behind in this browser.
        CookieManager.getInstance().removeAllCookies(null)
        if (::web.isInitialized) { web.clearCache(true); web.clearHistory(); web.clearFormData() }
        if (::web.isInitialized) { (web.parent as? ViewGroup)?.removeView(web); web.destroy() }
        super.onDestroy()
    }

    private companion object {
        const val DESKTOP_VIEWPORT_JS = """(function(){
  if (window.__desk) return; window.__desk = 1;
  // Make scripts that sniff for a phone see a desktop computer too.
  try {
    function def(o, k, v) { try { Object.defineProperty(o, k, {get: function () { return v; }, configurable: true}); } catch (e) {} }
    def(navigator, 'platform', 'Win32'); def(navigator, 'maxTouchPoints', 0);
    def(navigator, 'userAgentData', {mobile: false, platform: 'Windows', brands: [{brand: 'Chromium', version: '120'}, {brand: 'Google Chrome', version: '120'}],
      getHighEntropyValues: function () { return Promise.resolve({platform: 'Windows', mobile: false}); }});
    def(Screen.prototype, 'width', 1920); def(Screen.prototype, 'height', 1080); def(Screen.prototype, 'availWidth', 1920); def(Screen.prototype, 'availHeight', 1040);
  } catch (e) {}
  var C = 'width=1280, minimum-scale=0.1, maximum-scale=5, user-scalable=yes', q = false;
  function fix() {
    q = false; var m = document.querySelector('meta[name=viewport]');
    if (!m) { m = document.createElement('meta'); m.name = 'viewport'; (document.head || document.documentElement).appendChild(m); }
    if (m.content !== C) m.content = C;
  }
  fix();
  new MutationObserver(function () { if (!q) { q = true; setTimeout(fix, 0); } })
    .observe(document.documentElement, {childList: true, subtree: true, attributes: true, attributeFilter: ['content', 'name']});
})();"""
        /** Fills the visible login fields; keeps watching ~20s so multi-step and script-built forms work. */
        const val FILL_JS = """function(u, p) {
  function vis(e) { var r = e.getBoundingClientRect(), s = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; }
  function set(e, v) {
    var d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value');
    d.set.call(e, v);
    e.dispatchEvent(new Event('input', {bubbles: true})); e.dispatchEvent(new Event('change', {bubbles: true}));
  }
  function run() {
    var all = [].slice.call(document.querySelectorAll('input')).filter(vis);
    var pw = all.filter(function (i) { return i.type === 'password' && !i.readOnly; })[0];
    var texts = all.filter(function (i) { return ['', 'text', 'email', 'tel'].indexOf(i.type) >= 0 && !i.readOnly && !i.disabled; });
    var user = null;
    if (pw) { for (var k = all.indexOf(pw) - 1; k >= 0; k--) if (texts.indexOf(all[k]) >= 0) { user = all[k]; break; } }
    else user = texts.filter(function (i) { return /user|email|login|mail|phone|mobile|customer|account|id/i.test(i.name + ' ' + i.id + ' ' + i.autocomplete + ' ' + i.placeholder); })[0] || null;
    if (user && u && !user.value) set(user, u);
    if (pw && p && !pw.value) set(pw, p);
    return !!(user || pw);
  }
  run();
  var t = null, stop = Date.now() + 20000;
  new MutationObserver(function (m, o) {
    if (Date.now() > stop) return o.disconnect();
    clearTimeout(t); t = setTimeout(run, 300);
  }).observe(document.documentElement, {childList: true, subtree: true});
}"""
    }
}
