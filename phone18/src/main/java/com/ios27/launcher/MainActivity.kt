package com.ios27.launcher

import android.accessibilityservice.AccessibilityService
import android.annotation.SuppressLint
import android.app.AppOpsManager
import android.app.NotificationManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.BroadcastReceiver
import android.content.IntentFilter
import android.os.Process
import android.speech.RecognizerIntent
import android.view.View
import android.bluetooth.BluetoothAdapter
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Shader
import android.graphics.drawable.AdaptiveIconDrawable
import android.graphics.drawable.Drawable
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.media.AudioManager
import android.net.Uri
import android.net.wifi.WifiManager
import android.os.Build
import android.view.WindowManager
import android.os.Bundle
import android.provider.AlarmClock
import android.provider.OpenableColumns
import java.io.File
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URI
import java.net.URL
import java.util.concurrent.Executors
import android.provider.MediaStore
import android.provider.Settings
import android.util.Base64
import android.view.KeyEvent
import android.webkit.JavascriptInterface
import android.webkit.JsPromptResult
import android.webkit.JsResult
import android.webkit.WebChromeClient
import android.widget.EditText
import androidx.appcompat.app.AlertDialog
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.util.concurrent.ConcurrentHashMap

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private var safari: SafariEngine? = null
    private var camera: CameraEngine? = null

    @Volatile
    private var apps: List<AppInfo> = emptyList()
    private val iconCache = ConcurrentHashMap<String, String>()
    private var torchOn = false
    private var wasScreenOff = false
    private val llmExecutor = Executors.newSingleThreadExecutor()
    private val netExecutor = Executors.newFixedThreadPool(2)

    private val loadingApps = java.util.concurrent.atomic.AtomicBoolean(false)
    private val reloadApps = java.util.concurrent.atomic.AtomicBoolean(false)

    /** Runs JS on the UI thread, and never touches a WebView that is already gone (late callbacks from worker threads used to hit a destroyed view). */
    private fun evalJs(code: String) {
        runOnUiThread {
            if (!isFinishing && !isDestroyed && ::webView.isInitialized) webView.evaluateJavascript(code, null)
        }
    }

    private fun modelFile() = File(filesDir, "model.litertlm")

    private val pickModel =
        registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
            if (uri != null) Thread { importModel(uri) }.start()
        }

    private val powerReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            val on = intent?.action == Intent.ACTION_POWER_CONNECTED
            evalJs("window.onPower && window.onPower(" + on + ")")
        }
    }

    private val screenReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            wasScreenOff = true
        }
    }

    private val speech =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
            val t = r.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
            if (t != null) evalJs("window.onSpeech(" + JSONObject.quote(t) + ")")
        }

    private val phonePermReq =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { _ ->
            evalJs("window.onPhonePerms && window.onPhonePerms()")
        }

    private val camPermReq =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { _ ->
            evalJs("window.onCamPerms && window.onCamPerms()")
        }

    private val smsPermReq =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { _ ->
            evalJs("window.onSmsPerms && window.onSmsPerms()")
        }

    private val pickImage =
        registerForActivityResult(ActivityResultContracts.GetContent()) { uri ->
            if (uri != null) Thread { loadWallpaper(uri) }.start()
        }

    private fun hideStatusBar() {
        val c = WindowCompat.getInsetsController(window, window.decorView)
        c.systemBarsBehavior = androidx.core.view.WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        c.hide(androidx.core.view.WindowInsetsCompat.Type.statusBars())
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) hideStatusBar()
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        // Keep the real status bar and nav bar readable: white icons on a light scrim
        @Suppress("DEPRECATION") run { window.statusBarColor = Color.parseColor("#55000000")
        window.navigationBarColor = Color.parseColor("#55000000") }
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = false
        }
        // The launcher draws its own iOS status bar, so hide the Android one (no double bar)
        if (Build.VERSION.SDK_INT >= 28) {
            window.attributes = window.attributes.apply {
                layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
        }
        hideStatusBar()

        webView = findViewById(R.id.webView)
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null)
        webView.overScrollMode = View.OVER_SCROLL_NEVER
        webView.isVerticalScrollBarEnabled = false
        webView.isHorizontalScrollBarEnabled = false
        ContextCompat.registerReceiver(
            this, screenReceiver, IntentFilter(Intent.ACTION_SCREEN_OFF), ContextCompat.RECEIVER_NOT_EXPORTED
        )
        ContextCompat.registerReceiver(
            this, powerReceiver,
            IntentFilter().apply { addAction(Intent.ACTION_POWER_CONNECTED); addAction(Intent.ACTION_POWER_DISCONNECTED) },
            ContextCompat.RECEIVER_NOT_EXPORTED
        )
        webView.setBackgroundColor(Color.TRANSPARENT)
        with(webView.settings) {
            javaScriptEnabled = true
            mediaPlaybackRequiresUserGesture = false
            domStorageEnabled = true
            allowFileAccess = false      // android_asset/ is still readable
            allowContentAccess = false
        }
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val url = request.url
                if (url.scheme == "file" && url.path?.startsWith("/android_asset/") == true) return false
                if (url.scheme !in setOf("http", "https", "mailto", "tel", "sms")) return true  // never fire arbitrary intent:// links
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, url).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                } catch (_: Exception) {
                }
                return true
            }
        }
        // alert()/confirm()/prompt() do nothing in a bare WebView, so show them as real dialogs
        webView.webChromeClient = object : WebChromeClient() {
            override fun onJsAlert(view: WebView, url: String?, message: String?, result: JsResult): Boolean {
                if (isFinishing) { result.cancel(); return true }
                AlertDialog.Builder(this@MainActivity).setMessage(message).setPositiveButton("OK") { _, _ -> result.confirm() }
                    .setOnCancelListener { result.cancel() }.show()
                return true
            }

            override fun onJsConfirm(view: WebView, url: String?, message: String?, result: JsResult): Boolean {
                if (isFinishing) { result.cancel(); return true }
                AlertDialog.Builder(this@MainActivity).setMessage(message)
                    .setPositiveButton("OK") { _, _ -> result.confirm() }.setNegativeButton("Cancel") { _, _ -> result.cancel() }
                    .setOnCancelListener { result.cancel() }.show()
                return true
            }

            override fun onJsPrompt(view: WebView, url: String?, message: String?, defaultValue: String?, result: JsPromptResult): Boolean {
                if (isFinishing) { result.cancel(); return true }
                val input = EditText(this@MainActivity)
                input.setText(defaultValue ?: "")
                AlertDialog.Builder(this@MainActivity).setMessage(message).setView(input)
                    .setPositiveButton("OK") { _, _ -> result.confirm(input.text.toString()) }
                    .setNegativeButton("Cancel") { _, _ -> result.cancel() }
                    .setOnCancelListener { result.cancel() }.show()
                return true
            }
        }
        safari = SafariEngine(this, findViewById(R.id.root)) { js -> evalJs(js) }
        camera = CameraEngine(this, findViewById(R.id.root)) { js -> evalJs(js) }
        webView.addJavascriptInterface(Bridge(), "Android")
        webView.loadUrl("file:///android_asset/index.html")

        // Back closes whichever panel is open; otherwise it stays on the home screen
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                evalJs("window.onBack ? window.onBack() : false")
            }
        })
    }

    override fun onResume() {
        super.onResume()
        NotifService.onChange = { evalJs("window.onNotifs && window.onNotifs()") }
        loadApps()
        applyRefreshRate()
        evalJs("window.onResumed && window.onResumed()")
        if (wasScreenOff) {
            wasScreenOff = false
            evalJs("window.onWake && window.onWake()")
        }
    }

    override fun onDestroy() {
        try {
            safari?.destroy()
            camera?.destroy()
        } catch (_: Exception) {
        }
        try {
            unregisterReceiver(screenReceiver)
            unregisterReceiver(powerReceiver)
        } catch (_: Exception) {
        }
        try {
            LocalLlm.release()
        } catch (_: Throwable) {
        }
        llmExecutor.shutdownNow()
        netExecutor.shutdownNow()
        storeSupport.shutdown()
        if (::webView.isInitialized) {
            webView.removeJavascriptInterface("Android")
            webView.stopLoading()
            (webView.parent as? android.view.ViewGroup)?.removeView(webView)
            webView.destroy()
        }
        super.onDestroy()
    }

    /** Ask the display for its highest refresh rate (90/120/144 Hz where the phone has it). */
    /** Highest refresh rate this screen offers at its current resolution (e.g. 120 Hz). */
    @Suppress("DEPRECATION")
    private fun bestMode(): android.view.Display.Mode? {
        if (Build.VERSION.SDK_INT < 23) return null
        val d = windowManager.defaultDisplay
        val cur = d.mode
        return d.supportedModes
            .filter { it.physicalWidth == cur.physicalWidth && it.physicalHeight == cur.physicalHeight }
            .maxByOrNull { it.refreshRate }
    }

    /** Ask Android to run the launcher at the screen's top refresh rate. */
    private fun applyRefreshRate() {
        try {
            val best = bestMode() ?: return
            val lp = window.attributes
            lp.preferredDisplayModeId = best.modeId
            lp.preferredRefreshRate = best.refreshRate
            window.attributes = lp
        } catch (_: Exception) {
        }
    }

    /** Copies the model file you pick into the app's private storage (llama-style models are large, so this shows progress). */
    private fun importModel(uri: Uri) {
        fun js(code: String) = evalJs(code)
        val tmp = File(filesDir, "model.tmp")
        try {
            var name = "model.litertlm"
            var total = 0L
            contentResolver.query(uri, null, null, null, null)?.use { c ->
                if (c.moveToFirst()) {
                    val ni = c.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (ni >= 0) name = c.getString(ni) ?: name
                    val si = c.getColumnIndex(OpenableColumns.SIZE)
                    if (si >= 0 && !c.isNull(si)) total = c.getLong(si)
                }
            }
            var done = 0L
            var lastPct = -1
            contentResolver.openInputStream(uri)?.use { input ->
                tmp.outputStream().use { out ->
                    val buf = ByteArray(1 shl 20)
                    while (true) {
                        val n = input.read(buf)
                        if (n < 0) break
                        out.write(buf, 0, n)
                        done += n
                        if (total > 0) {
                            val pct = (done * 100 / total).toInt()
                            if (pct != lastPct) {
                                lastPct = pct
                                js("window.onModelProgress($pct)")
                            }
                        }
                    }
                }
            } ?: throw IllegalStateException("Couldn't open that file")
            LocalLlm.release()
            val dest = modelFile()
            if (dest.exists()) dest.delete()
            if (!tmp.renameTo(dest)) throw IllegalStateException("Couldn't save the model")
            getSharedPreferences("llm", MODE_PRIVATE).edit().putString("name", name).apply()
            js("window.onModelReady(" + JSONObject.quote(name) + ")")
        } catch (t: Throwable) {
            tmp.delete()
            js("window.onModelError(" + JSONObject.quote(t.message ?: "Import failed") + ")")
        }
    }

    private fun accountPrefs() = getSharedPreferences("account", MODE_PRIVATE)

    /** The address the user typed, else the one built into this APK (set by the LAUNCHER_SERVER build variable). */
    // App store support (download + verify + install, uninstall, file picking, uploads)
    private val storeSupport = StoreSupport(
        this, { webView }, { serverBase() }, { accountPrefs().getString("token", "") ?: "" }
    )

    private fun serverBase(): String {
        val s = accountPrefs().getString("server", "") ?: ""
        return if (s.isNotEmpty()) s else BuildConfig.DEFAULT_SERVER
    }

    /** Reads at most max bytes so a bad server can't fill the phone's memory. */
    private fun readLimited(input: InputStream, max: Int): String {
        val out = ByteArrayOutputStream()
        val buf = ByteArray(8192)
        var total = 0
        while (true) {
            val n = input.read(buf)
            if (n < 0) break
            total += n
            if (total > max) throw IllegalStateException("Response too large")
            out.write(buf, 0, n)
        }
        return out.toString("UTF-8")
    }

    private fun hasUsageAccess(): Boolean {
        val ops = getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
        @Suppress("DEPRECATION")
        val mode = ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), packageName)
        return mode == AppOpsManager.MODE_ALLOWED
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        if (intent.hasCategory(Intent.CATEGORY_HOME)) {
            evalJs("window.onHome && window.onHome()")
        }
    }

    private fun toast(msg: String) = Toast.makeText(this, msg, Toast.LENGTH_SHORT).show()

    private fun launchPackage(pkg: String) {
        val intent = packageManager.getLaunchIntentForPackage(pkg)
        if (intent == null) {
            toast("Can't open that app")
            return
        }
        try {
            startActivity(intent)
        } catch (_: Exception) {
            toast("Can't open that app")
        }
    }

    private fun loadApps() {
        // one scan at a time; a request that arrives mid-scan triggers exactly one more scan afterwards
        if (!loadingApps.compareAndSet(false, true)) { reloadApps.set(true); return }
        Thread {
          try {
            val pm = packageManager
            val query = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
            val list = pm.queryIntentActivities(query, 0)
                .filter { it.activityInfo.packageName != packageName }
                .distinctBy { it.activityInfo.packageName }
                .map {
                    val pkg = it.activityInfo.packageName
                    val custom = customIcon(pkg)
                    AppInfo(it.loadLabel(pm).toString(), pkg, custom ?: it.loadIcon(pm), custom != null)
                }
                .sortedBy { it.name.lowercase() }
            runOnUiThread {
                if (!isFinishing && !isDestroyed) {
                    apps = list
                    iconCache.clear()
                    evalJs("window.onAppsChanged && window.onAppsChanged()")
                }
            }
          } catch (_: Throwable) {
          } finally {
            loadingApps.set(false)
            if (reloadApps.getAndSet(false) && !isFinishing && !isDestroyed) runOnUiThread { loadApps() }
          }
        }.start()
    }

    // Original icon pack (no third-party logos). Unlisted apps keep their own icon.
    private fun customIcon(pkg: String): Drawable? {
        val res = when (pkg) {
            "com.whatsapp", "com.whatsapp.w4b" -> R.drawable.ic_chat
            "com.zhiliaoapp.musically", "com.ss.android.ugc.trill" -> R.drawable.ic_clips
            "com.instagram.android" -> R.drawable.ic_social
            "com.google.android.youtube" -> R.drawable.ic_video
            "com.spotify.music" -> R.drawable.ic_music
            "com.google.android.apps.messaging", "com.samsung.android.messaging" -> R.drawable.ic_messages
            "com.google.android.dialer", "com.samsung.android.dialer", "com.android.dialer" -> R.drawable.ic_phone
            "com.google.android.apps.photos", "com.sec.android.gallery3d" -> R.drawable.ic_photos
            "com.google.android.apps.maps" -> R.drawable.ic_maps
            "com.sec.android.app.camera", "com.google.android.GoogleCamera",
            "com.android.camera", "com.android.camera2" -> R.drawable.ic_camera
            "com.android.settings" -> R.drawable.ic_settings
            "com.google.android.gm" -> R.drawable.ic_mail
            "com.google.android.calendar", "com.samsung.android.calendar" -> R.drawable.ic_calendar
            "com.google.android.calculator", "com.sec.android.app.popupcalculator",
            "com.android.calculator2" -> R.drawable.ic_calculator
            else -> return null
        }
        return ContextCompat.getDrawable(this, res)
    }

    private fun loadWallpaper(uri: Uri) {
        try {
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
            var sample = 1
            if (bounds.outWidth <= 0 || bounds.outHeight <= 0) { runOnUiThread { toast("Couldn't load that image") }; return }
            while (bounds.outWidth / sample > 1400 || bounds.outHeight / sample > 2400) sample *= 2
            val opts = BitmapFactory.Options().apply { inSampleSize = sample }
            val bmp = contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, opts) }
            if (bmp == null) {
                runOnUiThread { toast("Couldn't load that image") }
                return
            }
            val out = ByteArrayOutputStream()
            bmp.compress(Bitmap.CompressFormat.JPEG, 80, out)
            bmp.recycle()
            val data = "data:image/jpeg;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
            runOnUiThread { evalJs("window.onWallpaper(" + JSONObject.quote(data) + ")") }
        } catch (_: Exception) {
            runOnUiThread { toast("Couldn't load that image") }
        }
    }

    private fun canWrite(): Boolean =
        if (Build.VERSION.SDK_INT >= 23) Settings.System.canWrite(this) else true

    private fun requestWrite() {
        toast("Allow \"Modify system settings\" for this launcher, then try again")
        try {
            startActivity(
                Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS, Uri.parse("package:$packageName"))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            )
        } catch (_: Exception) {
        }
    }

    private fun setTorchMode(on: Boolean) {
        try {
            val cm = getSystemService(Context.CAMERA_SERVICE) as CameraManager
            val id = cm.cameraIdList.firstOrNull {
                cm.getCameraCharacteristics(it).get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
            }
            if (id == null) {
                toast("No torch on this phone")
                return
            }
            cm.setTorchMode(id, on)
            torchOn = on
        } catch (_: Exception) {
            toast("Torch not available")
        }
    }

    private fun globalAction(name: String): Boolean {
        val svc = ControlService.instance ?: return false
        val action = when (name) {
            "notifications" -> AccessibilityService.GLOBAL_ACTION_NOTIFICATIONS
            "quick" -> AccessibilityService.GLOBAL_ACTION_QUICK_SETTINGS
            "power" -> AccessibilityService.GLOBAL_ACTION_POWER_DIALOG
            "recents" -> AccessibilityService.GLOBAL_ACTION_RECENTS
            "lock" -> if (Build.VERSION.SDK_INT >= 28) AccessibilityService.GLOBAL_ACTION_LOCK_SCREEN else return false
            "shot" -> if (Build.VERSION.SDK_INT >= 28) AccessibilityService.GLOBAL_ACTION_TAKE_SCREENSHOT else return false
            else -> return false
        }
        return svc.performGlobalAction(action)
    }

    @SuppressLint("WrongConstant")
    private fun expandPanel(method: String) {
        try {
            val sb = getSystemService("statusbar")
            Class.forName("android.app.StatusBarManager").getMethod(method).invoke(sb)
        } catch (_: Exception) {
            toast("Swipe down from the very top of the screen")
        }
    }

    /** What index.html can call: Android.getApps(), getIcon(pkg), openApp(pkg) and the Control Center helpers. */
    inner class Bridge {
        @JavascriptInterface
        fun getApps(): String {
            val arr = JSONArray()
            for (a in apps) arr.put(JSONObject().put("name", a.name).put("pkg", a.pkg))
            return arr.toString()
        }

        @SuppressLint("NewApi")
        @JavascriptInterface
        fun getIcon(pkg: String): String {
            iconCache[pkg]?.let { return it }
            val app = apps.firstOrNull { it.pkg == pkg } ?: return ""
            return try {
                val size = 120
                val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
                val c = Canvas(bmp)
                val d = app.icon.constantState?.newDrawable()?.mutate() ?: app.icon
                if (Build.VERSION.SDK_INT >= 26 && d is AdaptiveIconDrawable) {
                    // Draw both layers edge-to-edge so the icon fills the glass tile (the launcher applies the shape)
                    val k = size / 72f
                    val off = (-18 * k).toInt()
                    val full = (108 * k).toInt()
                    d.background?.let { it.setBounds(off, off, off + full, off + full); it.draw(c) }
                    d.foreground?.let { it.setBounds(off, off, off + full, off + full); it.draw(c) }
                } else if (app.full) {
                    d.setBounds(0, 0, size, size)
                    d.draw(c)
                } else {
                    // Old-style icon: sit it on a soft light glass tile
                    val p = Paint(Paint.ANTI_ALIAS_FLAG)
                    p.shader = LinearGradient(
                        0f, 0f, 0f, size.toFloat(),
                        Color.parseColor("#F6F7FB"), Color.parseColor("#D5D9E4"), Shader.TileMode.CLAMP
                    )
                    c.drawRect(0f, 0f, size.toFloat(), size.toFloat(), p)
                    val inset = (size * 0.14f).toInt()
                    d.setBounds(inset, inset, size - inset, size - inset)
                    d.draw(c)
                }
                val out = ByteArrayOutputStream()
                bmp.compress(Bitmap.CompressFormat.PNG, 100, out)
                val uri = "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
                bmp.recycle()
                iconCache[pkg] = uri
                uri
            } catch (_: Exception) {
                ""
            }
        }

        @JavascriptInterface
        fun openApp(pkg: String) {
            runOnUiThread { launchPackage(pkg) }
        }

        @JavascriptInterface
        fun pickWallpaper() {
            runOnUiThread { pickImage.launch("image/*") }
        }

        @JavascriptInterface
        fun notifAccess(): Boolean = NotifService.inst != null

        @JavascriptInterface
        fun notifs(): String = NotifService.json()

        @JavascriptInterface
        fun notifClear(key: String) { NotifService.clear(key) }

        @JavascriptInterface
        fun notifClearAll() { NotifService.clearAll() }

        @JavascriptInterface
        fun notifOpen(key: String): Boolean = NotifService.open(key)

        @JavascriptInterface
        fun notifSettings() {
            runOnUiThread {
                try { startActivity(Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) } catch (_: Exception) {}
            }
        }

        @JavascriptInterface
        fun openNotifications() {
            runOnUiThread { if (!this@MainActivity.globalAction("notifications")) expandPanel("expandNotificationsPanel") }
        }

        @JavascriptInterface
        fun openQuickSettings() {
            runOnUiThread { if (!this@MainActivity.globalAction("quick")) expandPanel("expandSettingsPanel") }
        }

        /** Returns "ok", or "need:a11y" when Full Control isn't switched on yet. */
        @JavascriptInterface
        fun globalAction(name: String): String {
            return if (this@MainActivity.globalAction(name)) "ok" else "need:a11y"
        }

        @JavascriptInterface
        fun openAccessibilitySettings() {
            runOnUiThread {
                toast("Find \"iOS 27 Launcher\" and switch it on")
                try {
                    startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                } catch (_: Exception) {
                }
            }
        }

        @JavascriptInterface
        fun getStates(): String {
            val o = JSONObject()
            val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
            try {
                val wm = applicationContext.getSystemService(Context.WIFI_SERVICE) as WifiManager
                o.put("wifi", wm.isWifiEnabled)
            } catch (_: Exception) {
            }
            try {
                @Suppress("DEPRECATION")
                o.put("bt", BluetoothAdapter.getDefaultAdapter()?.isEnabled == true)
            } catch (_: Exception) {
            }
            o.put("torch", torchOn)
            o.put("a11y", ControlService.instance != null)
            o.put("usage", hasUsageAccess())
            o.put("write", canWrite())
            o.put("silent", am.ringerMode != AudioManager.RINGER_MODE_NORMAL)
            if (Build.VERSION.SDK_INT >= 23) {
                val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                o.put("dnd", nm.currentInterruptionFilter in 2..4)
            }
            try {
                o.put("rotate", Settings.System.getInt(contentResolver, Settings.System.ACCELEROMETER_ROTATION, 1) == 1)
                o.put("brightness", Settings.System.getInt(contentResolver, Settings.System.SCREEN_BRIGHTNESS, 128) * 100 / 255)
            } catch (_: Exception) {
            }
            val max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
            o.put("volume", am.getStreamVolume(AudioManager.STREAM_MUSIC) * 100 / max)
            return o.toString()
        }

        /** torch, dnd, rotate, silent. Returns "ok" or "need:write" / "need:dnd". */
        @JavascriptInterface
        fun toggle(name: String): String {
            runOnUiThread {
                when (name) {
                    "torch" -> setTorchMode(!torchOn)
                    "silent" -> {
                        val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
                        am.ringerMode = if (am.ringerMode == AudioManager.RINGER_MODE_NORMAL)
                            AudioManager.RINGER_MODE_VIBRATE else AudioManager.RINGER_MODE_NORMAL
                    }
                    "rotate" -> {
                        if (!canWrite()) requestWrite() else {
                            val on = Settings.System.getInt(contentResolver, Settings.System.ACCELEROMETER_ROTATION, 1) == 1
                            Settings.System.putInt(contentResolver, Settings.System.ACCELEROMETER_ROTATION, if (on) 0 else 1)
                        }
                    }
                    "dnd" -> {
                        if (Build.VERSION.SDK_INT >= 23) {
                            val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                            if (!nm.isNotificationPolicyAccessGranted) {
                                toast("Allow Do Not Disturb access for this launcher, then try again")
                                try {
                                    startActivity(Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                                } catch (_: Exception) {
                                }
                            } else {
                                val on = nm.currentInterruptionFilter in 2..4
                                nm.setInterruptionFilter(
                                    if (on) NotificationManager.INTERRUPTION_FILTER_ALL
                                    else NotificationManager.INTERRUPTION_FILTER_PRIORITY
                                )
                            }
                        }
                    }
                }
            }
            return "ok"
        }

        @JavascriptInterface
        fun setBrightness(percent: Int) {
            runOnUiThread {
                if (!canWrite()) {
                    requestWrite()
                } else {
                    Settings.System.putInt(contentResolver, Settings.System.SCREEN_BRIGHTNESS_MODE, Settings.System.SCREEN_BRIGHTNESS_MODE_MANUAL)
                    Settings.System.putInt(contentResolver, Settings.System.SCREEN_BRIGHTNESS, (percent.coerceIn(1, 100) * 255 / 100))
                }
            }
        }

        @JavascriptInterface
        fun setVolume(percent: Int) {
            val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
            am.setStreamVolume(AudioManager.STREAM_MUSIC, percent.coerceIn(0, 100) * max / 100, 0)
        }

        @JavascriptInterface
        fun media(key: String) {
            val code = when (key) {
                "play" -> KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE
                "next" -> KeyEvent.KEYCODE_MEDIA_NEXT
                "prev" -> KeyEvent.KEYCODE_MEDIA_PREVIOUS
                else -> return
            }
            val am = getSystemService(Context.AUDIO_SERVICE) as AudioManager
            am.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, code))
            am.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_UP, code))
        }

        @JavascriptInterface
        fun shortcut(name: String) {
            runOnUiThread {
                val intent = when (name) {
                    "wifi", "data" ->
                        if (Build.VERSION.SDK_INT >= 29) Intent(Settings.Panel.ACTION_INTERNET_CONNECTIVITY)
                        else Intent(if (name == "wifi") Settings.ACTION_WIFI_SETTINGS else Settings.ACTION_DATA_ROAMING_SETTINGS)
                    "bt" -> Intent(Settings.ACTION_BLUETOOTH_SETTINGS)
                    "air" -> Intent(Settings.ACTION_AIRPLANE_MODE_SETTINGS)
                    "display" -> Intent(Settings.ACTION_DISPLAY_SETTINGS)
                    "location" -> Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS)
                    "hotspot" -> Intent().setClassName("com.android.settings", "com.android.settings.TetherSettings")
                    "saver" -> Intent("android.settings.BATTERY_SAVER_SETTINGS")
                    "nfc" -> Intent(Settings.ACTION_NFC_SETTINGS)
                    "settings" -> Intent(Settings.ACTION_SETTINGS)
                    "camera" -> Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA)
                    "calc" -> Intent.makeMainSelectorActivity(Intent.ACTION_MAIN, Intent.CATEGORY_APP_CALCULATOR)
                    "clock" -> Intent(AlarmClock.ACTION_SHOW_ALARMS)
                    else -> return@runOnUiThread
                }
                try {
                    startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                } catch (_: Exception) {
                    toast("Not available on this phone")
                }
            }
        }

        private fun permOk(p: String): Boolean =
            ContextCompat.checkSelfPermission(this@MainActivity, p) == android.content.pm.PackageManager.PERMISSION_GRANTED

        /** Phone app: place a call (or open the dialer when calling isn't allowed yet). "voicemail" opens voicemail. */
        @JavascriptInterface
        fun setSystemWall(on: Boolean) {
            // black behind the page (no system-wallpaper flash on launch) unless the user chose "system wallpaper"
            runOnUiThread { window.setBackgroundDrawable(android.graphics.drawable.ColorDrawable(if (on) Color.TRANSPARENT else Color.BLACK)) }
        }

        @JavascriptInterface
        fun dial(number: String) {
            runOnUiThread {
                try {
                    val clean = number.filter { it.isDigit() || it == '+' || it == '*' || it == '#' }
                    val voicemail = number == "voicemail"
                    val uri = if (voicemail) Uri.parse("voicemail:") else Uri.fromParts("tel", clean, null)
                    val canCall = permOk(android.Manifest.permission.CALL_PHONE)
                    val action = if (canCall) Intent.ACTION_CALL else Intent.ACTION_DIAL
                    startActivity(Intent(action, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                } catch (_: Exception) {
                    toast("Can't place a call from this phone")
                }
            }
        }

        @JavascriptInterface
        fun sms(number: String) {
            runOnUiThread {
                try {
                    val clean = number.filter { it.isDigit() || it == '+' }
                    startActivity(Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + clean)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                } catch (_: Exception) {
                    toast("No messaging app found")
                }
            }
        }

        @JavascriptInterface
        fun smsPerms(): Boolean = permOk(android.Manifest.permission.READ_SMS) && permOk(android.Manifest.permission.SEND_SMS)

        @JavascriptInterface
        fun requestSmsPerms() {
            runOnUiThread {
                smsPermReq.launch(
                    arrayOf(
                        android.Manifest.permission.READ_SMS,
                        android.Manifest.permission.SEND_SMS,
                        android.Manifest.permission.READ_CONTACTS
                    )
                )
            }
        }

        /** Newest-first list of messages (inbox + sent) for the whole phone; the page groups them into conversations. */
        @JavascriptInterface
        fun smsAll(): String {
            val out = JSONArray()
            if (!permOk(android.Manifest.permission.READ_SMS)) return out.toString()
            try {
                val cur = contentResolver.query(
                    Uri.parse("content://sms"),
                    arrayOf("_id", "thread_id", "address", "body", "date", "type", "read"),
                    null, null, "date DESC"
                )
                if (cur != null) {
                    var n = 0
                    while (cur.moveToNext() && n < 4000) {
                        val type = cur.getInt(5)
                        if (type == 3) continue // drafts
                        out.put(
                            JSONObject().put("id", cur.getLong(0)).put("t", cur.getLong(1)).put("a", cur.getString(2) ?: "")
                                .put("b", cur.getString(3) ?: "").put("d", cur.getLong(4)).put("o", type != 1).put("r", cur.getInt(6) == 1)
                        )
                        n++
                    }
                    cur.close()
                }
            } catch (_: Exception) {
            }
            return out.toString()
        }

        /** "ok", "need:perm" or "fail". Another app can only store sent texts if it is the default SMS app, so the page also remembers what it sent. */
        @JavascriptInterface
        fun smsSend(to: String, body: String): String {
            if (!permOk(android.Manifest.permission.SEND_SMS)) return "need:perm"
            return try {
                val sm = if (Build.VERSION.SDK_INT >= 31) getSystemService(android.telephony.SmsManager::class.java) else android.telephony.SmsManager.getDefault()
                val parts = sm.divideMessage(body)
                val num = to.filter { it.isDigit() || it == '+' }
                if (num.isEmpty()) "fail" else { sm.sendMultipartTextMessage(num, null, parts, null, null); "ok" }
            } catch (_: Exception) {
                "fail"
            }
        }

        @JavascriptInterface
        fun phonePerms(): String {
            return JSONObject()
                .put("contacts", permOk(android.Manifest.permission.READ_CONTACTS))
                .put("calllog", permOk(android.Manifest.permission.READ_CALL_LOG))
                .put("call", permOk(android.Manifest.permission.CALL_PHONE))
                .toString()
        }

        @JavascriptInterface
        fun requestPhonePerms() {
            runOnUiThread {
                phonePermReq.launch(
                    arrayOf(
                        android.Manifest.permission.READ_CONTACTS,
                        android.Manifest.permission.READ_CALL_LOG,
                        android.Manifest.permission.CALL_PHONE
                    )
                )
            }
        }

        @JavascriptInterface
        fun getContacts(): String {
            val out = JSONArray()
            if (!permOk(android.Manifest.permission.READ_CONTACTS)) return out.toString()
            try {
                val ph = android.provider.ContactsContract.CommonDataKinds.Phone.CONTENT_URI
                val cur = contentResolver.query(
                    ph,
                    arrayOf(
                        android.provider.ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                        android.provider.ContactsContract.CommonDataKinds.Phone.NUMBER
                    ),
                    null, null,
                    android.provider.ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " COLLATE NOCASE ASC"
                )
                if (cur != null) {
                    val seen = HashSet<String>()
                    var n = 0
                    while (cur.moveToNext() && n < 3000) {
                        val name = cur.getString(0) ?: ""
                        val num = cur.getString(1) ?: ""
                        if (num.isEmpty()) continue
                        val key = name + "|" + num.filter { it.isDigit() }
                        if (!seen.add(key)) continue
                        out.put(JSONObject().put("n", name).put("p", num))
                        n++
                    }
                    cur.close()
                }
            } catch (_: Exception) {
            }
            return out.toString()
        }

        @JavascriptInterface
        fun getCallLog(): String {
            val out = JSONArray()
            if (!permOk(android.Manifest.permission.READ_CALL_LOG)) return out.toString()
            try {
                val cur = contentResolver.query(
                    android.provider.CallLog.Calls.CONTENT_URI,
                    arrayOf(
                        android.provider.CallLog.Calls.NUMBER,
                        android.provider.CallLog.Calls.CACHED_NAME,
                        android.provider.CallLog.Calls.TYPE,
                        android.provider.CallLog.Calls.DATE,
                        android.provider.CallLog.Calls.DURATION
                    ),
                    null, null, android.provider.CallLog.Calls.DATE + " DESC"
                )
                if (cur != null) {
                    var n = 0
                    while (cur.moveToNext() && n < 150) {
                        out.put(
                            JSONObject()
                                .put("p", cur.getString(0) ?: "")
                                .put("n", cur.getString(1) ?: "")
                                .put("t", cur.getInt(2))
                                .put("d", cur.getLong(3))
                                .put("s", cur.getLong(4))
                        )
                        n++
                    }
                    cur.close()
                }
            } catch (_: Exception) {
            }
            return out.toString()
        }

        /** Settings app: open any Android settings screen by action name (only android.settings.* is allowed). */
        @JavascriptInterface
        fun openSetting(action: String) {
            runOnUiThread {
                if (!action.startsWith("android.settings.")) return@runOnUiThread
                try {
                    startActivity(Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                } catch (_: Exception) {
                    toast("Not available on this phone")
                }
            }
        }

        /** Recently used apps (last 24h), newest first. Needs Usage access. */
        @JavascriptInterface
        fun getRecents(): String {
            val out = JSONArray()
            if (!hasUsageAccess()) return out.toString()
            try {
                val usm = getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
                val now = System.currentTimeMillis()
                val ev = usm.queryEvents(now - 24L * 3600L * 1000L, now)
                val last = LinkedHashMap<String, Long>()
                val e = UsageEvents.Event()
                while (ev.hasNextEvent()) {
                    ev.getNextEvent(e)
                    if (e.eventType == UsageEvents.Event.MOVE_TO_FOREGROUND) last[e.packageName] = e.timeStamp
                }
                val known = apps.associateBy { it.pkg }
                for ((pkg, _) in last.entries.sortedByDescending { it.value }) {
                    val a = known[pkg] ?: continue
                    out.put(JSONObject().put("name", a.name).put("pkg", pkg))
                    if (out.length() >= 12) break
                }
            } catch (_: Exception) {
            }
            return out.toString()
        }

        @JavascriptInterface
        fun requestUsageAccess() {
            runOnUiThread {
                toast("Find \"iOS 27 Launcher\" and allow usage access")
                try {
                    startActivity(Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                } catch (_: Exception) {
                }
            }
        }

        @JavascriptInterface
        fun listen() {
            runOnUiThread {
                try {
                    speech.launch(
                        Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                    )
                } catch (_: Exception) {
                    toast("Voice input isn't available on this phone")
                }
            }
        }

        /** Safe phone actions for the assistant: dial, sms, url, search, maps, alarm, timer. They open the app; you confirm. */
        @JavascriptInterface
        fun act(kind: String, a: String, b: String) {
            runOnUiThread {
                try {
                    val intent = when (kind) {
                        "dial" -> Intent(Intent.ACTION_DIAL, Uri.fromParts("tel", a.replace(Regex("[^0-9+*#]"), ""), null))
                        "sms" -> Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:" + Uri.encode(a.replace(Regex("[^0-9+]"), ""))))
                            .putExtra("sms_body", b)
                        "url" -> Intent(Intent.ACTION_VIEW, Uri.parse(if (a.startsWith("http://") || a.startsWith("https://")) a else "https://$a"))
                        "search" -> Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/search?q=" + Uri.encode(a)))
                        "maps" -> Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=" + Uri.encode(a)))
                        "alarm" -> {
                            val hm = a.split(":")
                            Intent(AlarmClock.ACTION_SET_ALARM)
                                .putExtra(AlarmClock.EXTRA_HOUR, hm[0].toInt())
                                .putExtra(AlarmClock.EXTRA_MINUTES, hm.getOrNull(1)?.toInt() ?: 0)
                                .putExtra(AlarmClock.EXTRA_MESSAGE, b)
                                .putExtra(AlarmClock.EXTRA_SKIP_UI, true)
                        }
                        "timer" -> Intent(AlarmClock.ACTION_SET_TIMER)
                            .putExtra(AlarmClock.EXTRA_LENGTH, a.toInt())
                            .putExtra(AlarmClock.EXTRA_MESSAGE, b)
                            .putExtra(AlarmClock.EXTRA_SKIP_UI, true)
                        else -> return@runOnUiThread
                    }
                    startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                } catch (_: Exception) {
                    toast("Couldn't do that on this phone")
                }
            }
        }

        @JavascriptInterface
        fun getHz(): Int = Math.round(bestMode()?.refreshRate ?: 60f)

        @JavascriptInterface
        fun getCharging(): Boolean {
            val i = registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
            val st = i?.getIntExtra(android.os.BatteryManager.EXTRA_STATUS, -1) ?: -1
            return st == android.os.BatteryManager.BATTERY_STATUS_CHARGING || st == android.os.BatteryManager.BATTERY_STATUS_FULL
        }

        @JavascriptInterface
        fun getBattery(): Int {
            val bm = getSystemService(Context.BATTERY_SERVICE) as android.os.BatteryManager
            return bm.getIntProperty(android.os.BatteryManager.BATTERY_PROPERTY_CAPACITY)
        }

        @JavascriptInterface
        fun llmStatus(): String {
            val f = modelFile()
            return JSONObject()
                .put("built", LocalLlm.BUILT)
                .put("installed", f.exists())
                .put("name", getSharedPreferences("llm", MODE_PRIVATE).getString("name", "") ?: "")
                .put("mb", f.length() / 1048576L)
                .toString()
        }

        @JavascriptInterface
        fun llmPick() {
            runOnUiThread {
                try {
                    pickModel.launch(arrayOf("*/*"))
                } catch (_: Exception) {
                    toast("No file picker available")
                }
            }
        }

        @JavascriptInterface
        fun llmRemove() {
            llmExecutor.execute {
                try {
                    LocalLlm.release()
                } catch (_: Throwable) {
                }
                modelFile().delete()
                runOnUiThread { evalJs("window.onModelRemoved()") }
            }
        }

        /** Runs the imported model on the phone (no internet) and returns the text through window.onLocal. */
        @JavascriptInterface
        fun llmAsk(id: Int, prompt: String) {
            llmExecutor.execute {
                var text = ""
                var err = ""
                try {
                    text = LocalLlm.generate(modelFile().absolutePath, prompt)
                } catch (t: Throwable) {
                    err = t.message ?: t.javaClass.simpleName
                }
                val js = "window.onLocal(" + id + "," + JSONObject.quote(text) + "," + JSONObject.quote(err) + ")"
                runOnUiThread { evalJs(js) }
            }
        }

        // ---------- Launcher account (your own server; no Google account) ----------

        @JavascriptInterface
        fun acctState(): String {
            val p = accountPrefs()
            return JSONObject()
                .put("server", serverBase())
                .put("builtIn", BuildConfig.DEFAULT_SERVER.isNotEmpty())
                .put("id", p.getString("id", "") ?: "")
                .put("signedIn", !p.getString("token", "").isNullOrEmpty())
                .toString()
        }

        /** Returns "" when saved, otherwise a message. Changing the server signs you out so the token never goes to another server. */
        @JavascriptInterface
        fun acctSetServer(url: String): String {
            val u = url.trim().trimEnd('/')
            val p = accountPrefs()
            if (u.isEmpty()) {
                if ((p.getString("server", "") ?: "").isNotEmpty()) p.edit().remove("server").remove("token").remove("id").apply()
                return ""
            }
            return try {
                val uri = URI(u)
                if (uri.scheme != "https" || uri.host.isNullOrEmpty() || uri.userInfo != null || u.length > 200 || uri.query != null) {
                    "Use a full https:// address, like https://my-server.example.com"
                } else {
                    if (p.getString("server", "") != u) p.edit().remove("token").remove("id").apply()
                    p.edit().putString("server", u).apply()
                    ""
                }
            } catch (_: Exception) {
                "That doesn't look like a web address"
            }
        }

        @JavascriptInterface
        fun appVersion(): String = BuildConfig.VERSION_NAME

        @JavascriptInterface
        fun storeInstalled(pkg: String): String = storeSupport.installed(pkg)

        @JavascriptInterface
        fun storeOpen(pkg: String) = storeSupport.open(pkg)

        @JavascriptInterface
        fun storeUninstall(pkg: String) = storeSupport.uninstall(pkg)

        @JavascriptInterface
        fun storeInstall(id: Int, appId: String, sha: String, pkg: String) = storeSupport.install(id, appId, sha, pkg)

        @JavascriptInterface
        fun storePick(kind: String) = storeSupport.pick(kind)

        @JavascriptInterface
        fun storeUpload(id: Int, kind: String, path: String) = storeSupport.upload(id, kind, path)

        @JavascriptInterface
        fun openUrl(url: String) = storeSupport.openUrl(url)

        @JavascriptInterface
        fun camPerms(): Boolean = camera?.hasPerms() ?: false

        @JavascriptInterface
        fun requestCamPerms() {
            runOnUiThread {
                val l = ArrayList<String>()
                l.add(android.Manifest.permission.CAMERA)
                l.add(android.Manifest.permission.RECORD_AUDIO)
                if (Build.VERSION.SDK_INT < 29) l.add(android.Manifest.permission.WRITE_EXTERNAL_STORAGE)
                camPermReq.launch(l.toTypedArray())
            }
        }

        /** Camera engine: start(top,height) stop flip mode(photo|video) flash(off|on|auto) zoom shoot record gallery hold(1|0). */
        @JavascriptInterface
        fun camera(cmd: String, a: String, b: String) {
            runOnUiThread {
                if (!isFinishing && !isDestroyed) {
                    try {
                        val c = camera ?: return@runOnUiThread
                        when (cmd) {
                            "start" -> c.start(a.toIntOrNull() ?: 0, b.toIntOrNull() ?: 400)
                            "stop" -> c.stop()
                            "flip" -> c.flip()
                            "mode" -> c.mode(a == "video")
                            "flash" -> c.setFlash(a)
                            "zoom" -> c.setZoom(a.toFloatOrNull() ?: 1f)
                            "shoot" -> c.shoot()
                            "record" -> c.record()
                            "gallery" -> c.gallery()
                            "hold" -> c.hold(a == "1")
                        }
                    } catch (_: Exception) {
                    }
                }
            }
        }

        /** Safari engine (real web pages in a native WebView between the launcher's iOS bars). */
        @JavascriptInterface
        fun safari(cmd: String, a: String, b: String) {
            runOnUiThread {
                if (!isFinishing && !isDestroyed) {
                    try {
                        safari?.cmd(cmd, a, b)
                    } catch (_: Exception) {
                    }
                }
            }
        }

        @JavascriptInterface
        fun acctSignOut() {
            accountPrefs().edit().remove("token").remove("id").apply()
        }

        /** Talks to your server over HTTPS. The sign-in token stays inside the app; the page only ever sees the result via window.onNet. */
        @JavascriptInterface
        fun acctRequest(id: Int, method: String, path: String, body: String) {
            netExecutor.execute {
                var status = 0
                var text = ""
                try {
                    val p = accountPrefs()
                    val base = serverBase()
                    if (base.isEmpty()) throw IllegalStateException("No server is set up yet")
                    if (!(path == "/health" || path.startsWith("/api/"))) throw IllegalArgumentException("Bad request")
                    if (method != "GET" && method != "POST" && method != "PUT") throw IllegalArgumentException("Bad request")
                    val c = URL(base + path).openConnection() as HttpURLConnection
                    c.requestMethod = method
                    c.connectTimeout = 15000
                    c.readTimeout = 20000
                    c.instanceFollowRedirects = false
                    c.setRequestProperty("Accept", "application/json")
                    val token = p.getString("token", "") ?: ""
                    val isAuthCall = path == "/api/login" || path == "/api/register" || path == "/api/recover"
                    if (token.isNotEmpty() && !isAuthCall) c.setRequestProperty("Authorization", "Bearer $token")
                    if (method != "GET") {
                        c.doOutput = true
                        c.setRequestProperty("Content-Type", "application/json")
                        c.outputStream.use { it.write(body.toByteArray()) }
                    }
                    status = c.responseCode
                    val stream = if (status in 200..299) c.inputStream else c.errorStream
                    text = if (stream != null) stream.use { readLimited(it, 1_000_000) } else ""
                    if (isAuthCall && status in 200..299) {
                        val j = JSONObject(text)
                        p.edit().putString("token", j.getString("token")).putString("id", j.getString("id")).apply()
                        text = JSONObject().put("id", j.getString("id")).put("recovery", j.optString("recovery", "")).toString()
                    }
                    // an expired/revoked session: forget it (but a wrong old password on /api/password is not that)
                    if (status == 401 && token.isNotEmpty() && !isAuthCall) p.edit().remove("token").remove("id").apply()
                    if (path == "/api/logout" || (path == "/api/account/delete" && status in 200..299)) {
                        p.edit().remove("token").remove("id").apply()
                    }
                } catch (e: Exception) {
                    status = 0
                    text = JSONObject().put("error", e.message ?: "No connection").toString()
                }
                val js = "window.onNet(" + id + "," + status + "," + JSONObject.quote(text) + ")"
                runOnUiThread { evalJs(js) }
            }
        }
    }
}
