package com.ios27.launcher

import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.net.Uri
import android.util.Base64
import android.view.View
import android.webkit.CookieManager
import android.webkit.DownloadListener
import android.webkit.WebSettings
import android.webkit.WebChromeClient
import android.webkit.WebChromeClient.CustomViewCallback
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.appcompat.app.AppCompatActivity
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream

/**
 * Real web pages for the launcher's Safari. The iOS-style bars are drawn by the launcher's own page;
 * the web content itself is a native WebView placed between them. Every method must run on the UI thread.
 */
class SafariEngine(
    private val act: AppCompatActivity,
    private val root: FrameLayout,
    private val emit: (String) -> Unit
) {
    private class Tab(val id: Int, val web: WebView) {
        var title = ""
        var url = ""
        var progress = 100
        var acc = 0
    }

    private val DESKTOP_UA =
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"

    private val tabs = ArrayList<Tab>()
    private var cur: Tab? = null
    private var nextId = 1
    private var top = 0
    private var bottom = 0
    private var visible = false
    private var held = false
    private var lastSent = -1

    private fun px(v: Int) = (v * act.resources.displayMetrics.density).toInt()

    @SuppressLint("SetJavaScriptEnabled")
    private fun make(tab: IntArray): WebView {
        val w = WebView(act)
        w.setBackgroundColor(Color.WHITE)
        w.overScrollMode = View.OVER_SCROLL_NEVER
        val s = w.settings
        s.javaScriptEnabled = true
        s.domStorageEnabled = true
        s.setSupportZoom(true)
        s.builtInZoomControls = true
        s.displayZoomControls = false
        s.useWideViewPort = true
        s.loadWithOverviewMode = true
        s.allowFileAccess = false
        s.allowContentAccess = false
        s.mediaPlaybackRequiresUserGesture = true
        s.mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
        // a plain browser user agent: the "wv" marker makes many sites (Google sign-in, video sites) treat this as an app
        s.userAgentString = WebSettings.getDefaultUserAgent(act).replace("; wv", "")
        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(w, true)
        w.setDownloadListener(DownloadListener { url, _, _, _, _ ->
            try {
                if (url.startsWith("http")) act.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            } catch (_: Exception) {
            }
        })
        w.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val u = request.url
                val sc = u.scheme ?: return true
                if (sc == "http" || sc == "https") return false
                if (sc == "tel" || sc == "mailto" || sc == "sms") {
                    try {
                        act.startActivity(Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                    } catch (_: Exception) {
                    }
                }
                return true
            }

            override fun onPageStarted(view: WebView, url: String, favicon: Bitmap?) {
                find(view)?.let { it.url = url; it.progress = 5 }
                send()
            }

            override fun onPageFinished(view: WebView, url: String) {
                find(view)?.let { it.url = url; it.progress = 100 }
                send()
            }

            override fun doUpdateVisitedHistory(view: WebView, url: String, isReload: Boolean) {
                find(view)?.let { if (!url.startsWith("data:")) it.url = url }
                send()
            }

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (!request.isForMainFrame) return
                val host = request.url.host ?: request.url.toString()
                val html = "<html><head><meta name='viewport' content='width=device-width,initial-scale=1'><style>" +
                    "body{font:17px -apple-system,Roboto,sans-serif;background:#f2f2f7;color:#000;text-align:center;padding:30vh 28px 0}" +
                    "h1{font-size:22px;margin:0 0 10px}p{color:#6d6d72;margin:0;line-height:1.4}" +
                    "@media(prefers-color-scheme:dark){body{background:#000;color:#fff}}</style></head><body>" +
                    "<h1>Safari Cannot Open the Page</h1><p>Safari cannot open the page because the server cannot be found or the connection was lost. ($host)</p></body></html>"
                view.loadDataWithBaseURL(request.url.toString(), html, "text/html", "utf-8", request.url.toString())
            }
        }
        w.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView, p: Int) {
                find(view)?.progress = p
                if (p == 100 || p - lastSent >= 12 || p < lastSent) { lastSent = p; send() }
            }

            private var custom: View? = null
            private var customCb: CustomViewCallback? = null

            // full-screen video
            override fun onShowCustomView(view: View, cb: CustomViewCallback) {
                if (custom != null) { cb.onCustomViewHidden(); return }
                custom = view
                customCb = cb
                root.addView(view, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
            }

            override fun onHideCustomView() {
                custom?.let { root.removeView(it) }
                custom = null
                customCb?.onCustomViewHidden()
                customCb = null
            }

            override fun onReceivedTitle(view: WebView, t: String?) {
                find(view)?.title = t ?: ""
                send()
            }
        }
        w.setOnScrollChangeListener { v, _, y, _, oy ->
            val t = find(v as WebView)
            if (t != null && t === cur) {
                t.acc += y - oy
                if (y <= 0) { t.acc = 0; emit("window.onSafariScroll&&window.onSafariScroll(-1)") }
                else if (t.acc > 40) { t.acc = 0; emit("window.onSafariScroll&&window.onSafariScroll(1)") }
                else if (t.acc < -40) { t.acc = 0; emit("window.onSafariScroll&&window.onSafariScroll(-1)") }
            }
        }
        return w
    }

    private fun find(v: WebView): Tab? = tabs.firstOrNull { it.web === v }

    private fun place(t: Tab) {
        val lp = (t.web.layoutParams as? FrameLayout.LayoutParams)
            ?: FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT)
        lp.topMargin = px(top)
        lp.bottomMargin = px(bottom)
        t.web.layoutParams = lp
    }

    private fun refresh() {
        for (t in tabs) {
            val on = t === cur && visible && !held
            t.web.visibility = if (on) View.VISIBLE else View.GONE
            if (on) place(t)
        }
    }

    private fun send() {
        val arr = JSONArray()
        for (t in tabs) arr.put(
            JSONObject().put("id", t.id).put("url", t.url).put("title", t.title).put("p", t.progress)
                .put("b", t.web.canGoBack()).put("f", t.web.canGoForward())
        )
        emit("window.onSafari&&window.onSafari(" + JSONObject().put("tabs", arr).put("cur", cur?.id ?: 0).toString() + ")")
    }

    private fun normalize(u: String): String {
        val s = u.trim()
        return if (s.startsWith("http://") || s.startsWith("https://")) s else "https://$s"
    }

    private fun addTab(url: String?) {
        val w = make(IntArray(0))
        val t = Tab(nextId++, w)
        tabs.add(t)
        root.addView(w, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        w.visibility = View.GONE
        cur = t
        if (!url.isNullOrBlank()) w.loadUrl(normalize(url))
    }

    /** One entry point for the page's JavaScript. */
    fun cmd(c: String, a: String, b: String) {
        when (c) {
            "new" -> { addTab(a); refresh(); send() }
            "select" -> { tabs.firstOrNull { it.id == a.toIntOrNull() }?.let { cur = it }; refresh(); send() }
            "close" -> {
                val t = tabs.firstOrNull { it.id == a.toIntOrNull() }
                if (t != null) {
                    tabs.remove(t)
                    root.removeView(t.web)
                    t.web.destroy()
                    if (cur === t) cur = tabs.lastOrNull()
                }
                refresh(); send()
            }
            "load" -> { cur?.let { it.web.loadUrl(normalize(a)) }; send() }
            "back" -> { cur?.web?.let { if (it.canGoBack()) it.goBack() } }
            "forward" -> { cur?.web?.let { if (it.canGoForward()) it.goForward() } }
            "reload" -> { cur?.web?.reload() }
            "stop" -> { cur?.web?.stopLoading() }
            "layout" -> { top = a.toIntOrNull() ?: 0; bottom = b.toIntOrNull() ?: 0; refresh() }
            "show" -> { visible = true; refresh(); send() }
            "hide" -> { visible = false; refresh() }
            "hold" -> { held = a == "1"; refresh() }
            "share" -> {
                val u = cur?.url ?: ""
                if (u.startsWith("http")) {
                    val i = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, u)
                    act.startActivity(Intent.createChooser(i, null).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                }
            }
            "thumbs" -> {
                val o = JSONObject()
                for (t in tabs) o.put(t.id.toString(), thumb(t))
                emit("window.onSafariThumbs&&window.onSafariThumbs(" + o.toString() + ")")
            }
            "desktop" -> cur?.web?.let { w ->
                w.settings.userAgentString = if (a == "1") DESKTOP_UA else WebSettings.getDefaultUserAgent(act).replace("; wv", "")
                w.reload()
            }
            "pause" -> tabs.forEach { it.web.onPause() }
            "resume" -> tabs.forEach { it.web.onResume() }
        }
    }

    private fun thumb(t: Tab): String {
        val w = t.web
        if (w.width <= 0 || w.height <= 0 || t.url.isEmpty()) return ""
        return try {
            val sc = 240f / w.width
            val bmp = Bitmap.createBitmap(240, (w.height * sc).toInt().coerceAtLeast(1), Bitmap.Config.RGB_565)
            val c = Canvas(bmp)
            c.scale(sc, sc)
            w.draw(c)
            val bos = ByteArrayOutputStream()
            bmp.compress(Bitmap.CompressFormat.JPEG, 60, bos)
            bmp.recycle()
            "data:image/jpeg;base64," + Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP)
        } catch (_: Throwable) {
            ""
        }
    }

    fun destroy() {
        for (t in tabs) {
            try {
                root.removeView(t.web)
                t.web.destroy()
            } catch (_: Exception) {
            }
        }
        tabs.clear()
        cur = null
    }
}
