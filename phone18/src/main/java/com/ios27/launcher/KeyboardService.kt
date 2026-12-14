package com.ios27.launcher

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.inputmethodservice.InputMethodService
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.text.InputType
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import org.json.JSONObject

/**
 * System-wide iOS-style keyboard. It hosts the same HTML keyboard that the launcher uses (assets/ios-keyboard.js)
 * and feeds the typed text to whatever app has focus.
 */
class KeyboardService : InputMethodService() {
    private var web: WebView? = null
    private var ready = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreateInputView(): View {
        val w = WebView(this)
        w.setBackgroundColor(Color.TRANSPARENT)
        w.settings.javaScriptEnabled = true
        w.settings.domStorageEnabled = true
        w.isVerticalScrollBarEnabled = false
        w.overScrollMode = View.OVER_SCROLL_NEVER
        w.addJavascriptInterface(Bridge(), "IME")
        w.loadUrl("file:///android_asset/ime.html")
        val dens = resources.displayMetrics.density
        w.layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, (300 * dens).toInt())
        web = w
        return w
    }

    override fun onStartInputView(info: EditorInfo, restarting: Boolean) {
        super.onStartInputView(info, restarting)
        pushField(info)
    }

    override fun onUpdateSelection(oldSelStart: Int, oldSelEnd: Int, newSelStart: Int, newSelEnd: Int, candidatesStart: Int, candidatesEnd: Int) {
        super.onUpdateSelection(oldSelStart, oldSelEnd, newSelStart, newSelEnd, candidatesStart, candidatesEnd)
        val before = currentInputConnection?.getTextBeforeCursor(80, 0)?.toString() ?: return
        js("window.IOSKB_IME && window.IOSKB_IME.ctx(" + JSONObject.quote(before) + ")")
    }

    override fun onDestroy() {
        web?.let {
            it.removeJavascriptInterface("IME")
            it.destroy()
        }
        web = null
        super.onDestroy()
    }

    private fun pushField(info: EditorInfo) {
        val cls = info.inputType and InputType.TYPE_MASK_CLASS
        val variation = info.inputType and InputType.TYPE_MASK_VARIATION
        val flags = info.inputType and InputType.TYPE_MASK_FLAGS
        var kind = "text"
        when (cls) {
            InputType.TYPE_CLASS_NUMBER -> kind = if ((flags and InputType.TYPE_NUMBER_FLAG_DECIMAL) != 0) "decimal" else "number"
            InputType.TYPE_CLASS_PHONE -> kind = "tel"
            InputType.TYPE_CLASS_TEXT -> {
                if (variation == InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS || variation == InputType.TYPE_TEXT_VARIATION_WEB_EMAIL_ADDRESS) kind = "email"
                else if (variation == InputType.TYPE_TEXT_VARIATION_URI) kind = "url"
                else if (variation == InputType.TYPE_TEXT_VARIATION_PASSWORD || variation == InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD || variation == InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD) kind = "password"
            }
        }
        val caps = when {
            (flags and InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS) != 0 -> "characters"
            (flags and InputType.TYPE_TEXT_FLAG_CAP_WORDS) != 0 -> "words"
            (flags and InputType.TYPE_TEXT_FLAG_CAP_SENTENCES) != 0 -> "sentences"
            else -> "none"
        }
        val noCorrect = (flags and InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS) != 0 || kind != "text"
        val action = info.imeOptions and EditorInfo.IME_MASK_ACTION
        val multi = (flags and InputType.TYPE_TEXT_FLAG_MULTI_LINE) != 0
        val hint = if (multi) "return" else when (action) {
            EditorInfo.IME_ACTION_GO -> "go"
            EditorInfo.IME_ACTION_SEARCH -> "search"
            EditorInfo.IME_ACTION_SEND -> "send"
            EditorInfo.IME_ACTION_NEXT -> "next"
            EditorInfo.IME_ACTION_DONE -> "done"
            else -> "return"
        }
        val before = currentInputConnection?.getTextBeforeCursor(80, 0)?.toString() ?: ""
        val o = JSONObject()
        o.put("kind", kind); o.put("hint", hint); o.put("caps", caps); o.put("ac", !noCorrect); o.put("before", before)
        val dark = (resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK) == android.content.res.Configuration.UI_MODE_NIGHT_YES
        js("window.IOSKB_IME && (window.IOSKB_IME.dark(" + dark + "), window.IOSKB_IME.field(" + o.toString() + "))")
    }

    private fun js(code: String) {
        val w = web ?: return
        w.post { w.evaluateJavascript(code, null) }
    }

    inner class Bridge {
        @JavascriptInterface
        fun commit(t: String) { web?.post { currentInputConnection?.commitText(t, 1) } }

        @JavascriptInterface
        fun del(n: Int) { web?.post { currentInputConnection?.deleteSurroundingText(n, 0) } }

        @JavascriptInterface
        fun enter() {
            web?.post {
                val ei = currentInputEditorInfo
                val action = (ei?.imeOptions ?: 0) and EditorInfo.IME_MASK_ACTION
                val multi = ((ei?.inputType ?: 0) and InputType.TYPE_TEXT_FLAG_MULTI_LINE) != 0
                if (multi || action == EditorInfo.IME_ACTION_NONE || action == EditorInfo.IME_ACTION_UNSPECIFIED) {
                    sendDownUpKeyEvents(android.view.KeyEvent.KEYCODE_ENTER)
                } else {
                    currentInputConnection?.performEditorAction(action)
                }
            }
        }

        @JavascriptInterface
        fun switchIme() {
            web?.post { (getSystemService(Context.INPUT_METHOD_SERVICE) as InputMethodManager).showInputMethodPicker() }
        }

        @JavascriptInterface
        fun vibrate() {
            try {
                val v = getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
                if (Build.VERSION.SDK_INT >= 26) {
                    v.vibrate(VibrationEffect.createOneShot(8, 60))
                } else {
                    @Suppress("DEPRECATION")
                    v.vibrate(8)
                }
            } catch (_: Throwable) {
            }
        }

        @JavascriptInterface
        fun resize(cssPx: Int) {
            web?.post {
                val w = web ?: return@post
                val lp = w.layoutParams ?: return@post
                lp.height = (cssPx * resources.displayMetrics.density).toInt()
                w.layoutParams = lp
            }
        }
    }
}
