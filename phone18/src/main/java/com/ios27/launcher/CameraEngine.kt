package com.ios27.launcher

import android.annotation.SuppressLint
import android.content.ContentValues
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.provider.MediaStore
import android.util.Base64
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.view.View
import android.widget.FrameLayout
import androidx.appcompat.app.AppCompatActivity
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.AspectRatio
import androidx.camera.core.FocusMeteringAction
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.video.MediaStoreOutputOptions
import androidx.camera.video.Quality
import androidx.camera.video.QualitySelector
import androidx.camera.video.Recorder
import androidx.camera.video.Recording
import androidx.camera.video.VideoCapture
import androidx.camera.video.VideoRecordEvent
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.util.concurrent.TimeUnit

/**
 * Live camera for the launcher's Camera app. The viewfinder is a native PreviewView placed between the page's bars;
 * the shutter, modes and zoom controls are drawn by the launcher page. Every method must run on the UI thread.
 */
class CameraEngine(
    private val act: AppCompatActivity,
    private val root: FrameLayout,
    private val emit: (String) -> Unit
) {
    private var preview: PreviewView? = null
    private var focusBox: View? = null
    private var provider: ProcessCameraProvider? = null
    private var camera: Camera? = null
    private var imageCapture: ImageCapture? = null
    private var videoCapture: VideoCapture<Recorder>? = null
    private var recording: Recording? = null
    private var front = false
    private var video = false
    private var flash = ImageCapture.FLASH_MODE_OFF
    private var top = 0
    private var height = 0
    private var running = false

    private fun px(v: Int) = (v * act.resources.displayMetrics.density).toInt()
    private fun send(o: JSONObject) = emit("window.onCamera && window.onCamera(" + o.toString() + ")")

    fun hasPerms(): Boolean =
        ContextCompat.checkSelfPermission(act, android.Manifest.permission.CAMERA) == android.content.pm.PackageManager.PERMISSION_GRANTED

    @SuppressLint("ClickableViewAccessibility")
    private fun ensureView(): PreviewView {
        preview?.let { return it }
        val v = PreviewView(act)
        v.implementationMode = PreviewView.ImplementationMode.COMPATIBLE
        v.scaleType = PreviewView.ScaleType.FILL_CENTER
        v.setBackgroundColor(Color.BLACK)
        val sc = ScaleGestureDetector(act, object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
            override fun onScale(d: ScaleGestureDetector): Boolean {
                val z = camera?.cameraInfo?.zoomState?.value ?: return true
                setZoom(z.zoomRatio * d.scaleFactor)
                return true
            }
        })
        v.setOnTouchListener { view, ev ->
            sc.onTouchEvent(ev)
            if (ev.action == MotionEvent.ACTION_UP && ev.pointerCount == 1 && !sc.isInProgress && ev.eventTime - ev.downTime < 300) {
                focusAt(ev.x, ev.y)
                view.performClick()
            }
            true
        }
        root.addView(v, FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT))
        val fb = View(act)
        val gd = GradientDrawable()
        gd.setColor(Color.TRANSPARENT)
        gd.setStroke(px(2), Color.parseColor("#FFCC00"))
        fb.background = gd
        fb.visibility = View.GONE
        root.addView(fb, FrameLayout.LayoutParams(px(74), px(74)))
        focusBox = fb
        preview = v
        return v
    }

    private fun place() {
        val v = preview ?: return
        val lp = (v.layoutParams as? FrameLayout.LayoutParams)
            ?: FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT)
        lp.width = FrameLayout.LayoutParams.MATCH_PARENT
        lp.height = px(height)
        lp.topMargin = px(top)
        lp.gravity = android.view.Gravity.TOP
        v.layoutParams = lp
    }

    private fun focusAt(x: Float, y: Float) {
        val v = preview ?: return
        val c = camera ?: return
        try {
            val pt = v.meteringPointFactory.createPoint(x, y)
            c.cameraControl.startFocusAndMetering(
                FocusMeteringAction.Builder(pt, FocusMeteringAction.FLAG_AF or FocusMeteringAction.FLAG_AE)
                    .setAutoCancelDuration(4, TimeUnit.SECONDS).build()
            )
            val fb = focusBox ?: return
            val lp = fb.layoutParams as FrameLayout.LayoutParams
            lp.gravity = android.view.Gravity.TOP or android.view.Gravity.START
            lp.leftMargin = (x - lp.width / 2).toInt()
            lp.topMargin = (px(top) + y - lp.height / 2).toInt()
            fb.layoutParams = lp
            fb.visibility = View.VISIBLE
            fb.scaleX = 1.35f; fb.scaleY = 1.35f; fb.alpha = 1f
            fb.animate().cancel()
            fb.animate().scaleX(1f).scaleY(1f).setDuration(200).withEndAction {
                fb.animate().alpha(0f).setStartDelay(900).setDuration(300).withEndAction { fb.visibility = View.GONE }.start()
            }.start()
        } catch (_: Exception) {
        }
    }

    fun start(topCss: Int, heightCss: Int) {
        top = topCss; height = heightCss
        ensureView(); place()
        preview?.visibility = View.VISIBLE
        if (!hasPerms()) { send(JSONObject().put("e", "need-perm")); return }
        val f = ProcessCameraProvider.getInstance(act)
        f.addListener({
            try { provider = f.get(); running = true; bind() } catch (_: Exception) { send(JSONObject().put("e", "error")) }
        }, ContextCompat.getMainExecutor(act))
    }

    private fun bind() {
        val p = provider ?: return
        val v = preview ?: return
        try {
            p.unbindAll()
            val sel = if (front) CameraSelector.DEFAULT_FRONT_CAMERA else CameraSelector.DEFAULT_BACK_CAMERA
            val pv = Preview.Builder().setTargetAspectRatio(AspectRatio.RATIO_4_3).build()
            pv.setSurfaceProvider(v.surfaceProvider)
            if (video) {
                val rec = Recorder.Builder().setQualitySelector(QualitySelector.from(Quality.HD)).build()
                val vc = VideoCapture.withOutput(rec)
                videoCapture = vc; imageCapture = null
                camera = p.bindToLifecycle(act, sel, pv, vc)
            } else {
                val ic = ImageCapture.Builder().setTargetAspectRatio(AspectRatio.RATIO_4_3)
                    .setCaptureMode(ImageCapture.CAPTURE_MODE_MINIMIZE_LATENCY).setFlashMode(flash).build()
                imageCapture = ic; videoCapture = null
                camera = p.bindToLifecycle(act, sel, pv, ic)
            }
            val z = camera?.cameraInfo?.zoomState?.value
            send(JSONObject().put("e", "ready").put("min", (z?.minZoomRatio ?: 1f).toDouble()).put("max", (z?.maxZoomRatio ?: 1f).toDouble()).put("front", front)
                .put("torch", camera?.cameraInfo?.hasFlashUnit() ?: false))
        } catch (_: Exception) {
            send(JSONObject().put("e", "error"))
        }
    }

    fun stop() {
        try { recording?.stop() } catch (_: Exception) {}
        recording = null
        try { provider?.unbindAll() } catch (_: Exception) {}
        camera = null; running = false
        preview?.visibility = View.GONE
        focusBox?.visibility = View.GONE
    }

    fun destroy() {
        stop()
        preview?.let { root.removeView(it) }
        focusBox?.let { root.removeView(it) }
        preview = null; focusBox = null
    }

    fun flip() { front = !front; if (running) bind() }

    fun mode(isVideo: Boolean) { if (video != isVideo) { video = isVideo; if (running) bind() } }

    fun setFlash(m: String) {
        flash = when (m) { "on" -> ImageCapture.FLASH_MODE_ON; "auto" -> ImageCapture.FLASH_MODE_AUTO; else -> ImageCapture.FLASH_MODE_OFF }
        imageCapture?.flashMode = flash
        if (video) try { camera?.cameraControl?.enableTorch(m == "on") } catch (_: Exception) {}
    }

    fun setZoom(r: Float) {
        val z = camera?.cameraInfo?.zoomState?.value ?: return
        val v = r.coerceIn(z.minZoomRatio, z.maxZoomRatio)
        camera?.cameraControl?.setZoomRatio(v)
        send(JSONObject().put("e", "zoom").put("v", v.toDouble()))
    }

    private fun thumb(uri: Uri?) {
        if (uri == null) return
        Thread {
            try {
                val bmp: Bitmap? = if (Build.VERSION.SDK_INT >= 29) {
                    try { act.contentResolver.loadThumbnail(uri, android.util.Size(160, 160), null) } catch (_: Exception) { null }
                } else {
                    act.contentResolver.openInputStream(uri)?.use { s ->
                        val o = BitmapFactory.Options(); o.inSampleSize = 16; BitmapFactory.decodeStream(s, null, o)
                    }
                }
                if (bmp != null) {
                    val bo = ByteArrayOutputStream()
                    bmp.compress(Bitmap.CompressFormat.JPEG, 70, bo)
                    val b64 = Base64.encodeToString(bo.toByteArray(), Base64.NO_WRAP)
                    act.runOnUiThread { send(JSONObject().put("e", "thumb").put("data", "data:image/jpeg;base64,$b64")) }
                }
            } catch (_: Exception) {
            }
        }.start()
    }

    fun shoot() {
        val ic = imageCapture ?: return
        val name = "IMG_" + System.currentTimeMillis()
        val cv = ContentValues()
        cv.put(MediaStore.MediaColumns.DISPLAY_NAME, name)
        cv.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg")
        if (Build.VERSION.SDK_INT >= 29) cv.put(MediaStore.MediaColumns.RELATIVE_PATH, "Pictures/Camera")
        val opts = ImageCapture.OutputFileOptions.Builder(act.contentResolver, MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv)
            .setMetadata(ImageCapture.Metadata().also { it.isReversedHorizontal = front }).build()
        send(JSONObject().put("e", "shutter"))
        ic.takePicture(opts, ContextCompat.getMainExecutor(act), object : ImageCapture.OnImageSavedCallback {
            override fun onImageSaved(r: ImageCapture.OutputFileResults) { thumb(r.savedUri) }
            override fun onError(e: ImageCaptureException) { send(JSONObject().put("e", "fail")) }
        })
    }

    @SuppressLint("MissingPermission")
    fun record() {
        val vc = videoCapture ?: return
        val rec = recording
        if (rec != null) { rec.stop(); recording = null; return }
        val cv = ContentValues()
        cv.put(MediaStore.MediaColumns.DISPLAY_NAME, "VID_" + System.currentTimeMillis())
        cv.put(MediaStore.MediaColumns.MIME_TYPE, "video/mp4")
        if (Build.VERSION.SDK_INT >= 29) cv.put(MediaStore.MediaColumns.RELATIVE_PATH, "Movies/Camera")
        val out = MediaStoreOutputOptions.Builder(act.contentResolver, MediaStore.Video.Media.EXTERNAL_CONTENT_URI).setContentValues(cv).build()
        var pending = vc.output.prepareRecording(act, out)
        if (ContextCompat.checkSelfPermission(act, android.Manifest.permission.RECORD_AUDIO) == android.content.pm.PackageManager.PERMISSION_GRANTED) pending = pending.withAudioEnabled()
        recording = pending.start(ContextCompat.getMainExecutor(act)) { ev ->
            if (ev is VideoRecordEvent.Start) send(JSONObject().put("e", "rec").put("on", true))
            if (ev is VideoRecordEvent.Finalize) {
                recording = null
                send(JSONObject().put("e", "rec").put("on", false))
                if (!ev.hasError()) thumb(ev.outputResults.outputUri)
            }
        }
    }

    fun gallery() {
        try {
            val i = Intent(Intent.ACTION_VIEW, MediaStore.Images.Media.EXTERNAL_CONTENT_URI).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            act.startActivity(i)
        } catch (_: Exception) {
        }
    }

    fun hold(on: Boolean) { preview?.visibility = if (on) View.GONE else if (running) View.VISIBLE else View.GONE; if (on) focusBox?.visibility = View.GONE }
}
