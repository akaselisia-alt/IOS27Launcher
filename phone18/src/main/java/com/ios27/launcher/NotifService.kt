package com.ios27.launcher

import android.app.Notification
import android.content.pm.PackageManager
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import org.json.JSONArray
import org.json.JSONObject

/** Feeds the launcher's iOS-style Notification Center. The user enables it once in Settings > Notification access. */
class NotifService : NotificationListenerService() {
    companion object {
        @Volatile var inst: NotifService? = null
        @Volatile var onChange: (() -> Unit)? = null

        fun json(): String {
            val arr = JSONArray()
            val s = inst ?: return arr.toString()
            val list = try { s.activeNotifications } catch (_: Exception) { null } ?: return arr.toString()
            val pm = s.packageManager
            for (n in list.sortedByDescending { it.postTime }) {
                if (n.packageName == s.packageName) continue
                if (n.isOngoing && (n.notification.flags and Notification.FLAG_FOREGROUND_SERVICE) != 0) continue
                val ex = n.notification.extras
                val title = ex.getCharSequence(Notification.EXTRA_TITLE)?.toString() ?: ""
                val text = (ex.getCharSequence(Notification.EXTRA_BIG_TEXT) ?: ex.getCharSequence(Notification.EXTRA_TEXT))?.toString() ?: ""
                if (title.isEmpty() && text.isEmpty()) continue
                if ((n.notification.flags and Notification.FLAG_GROUP_SUMMARY) != 0) continue
                val label = try { pm.getApplicationLabel(pm.getApplicationInfo(n.packageName, 0)).toString() } catch (_: PackageManager.NameNotFoundException) { n.packageName }
                arr.put(JSONObject().put("key", n.key).put("pkg", n.packageName).put("app", label).put("title", title)
                    .put("text", text).put("time", n.postTime).put("open", n.notification.contentIntent != null).put("clear", n.isClearable))
            }
            return arr.toString()
        }

        fun clear(key: String) { try { inst?.cancelNotification(key) } catch (_: Exception) {} }
        fun clearAll() { try { inst?.cancelAllNotifications() } catch (_: Exception) {} }
        fun open(key: String): Boolean {
            val s = inst ?: return false
            return try {
                val n = s.activeNotifications.firstOrNull { it.key == key } ?: return false
                n.notification.contentIntent?.send()
                if (n.notification.flags and Notification.FLAG_AUTO_CANCEL != 0) s.cancelNotification(key)
                true
            } catch (_: Exception) { false }
        }
    }

    override fun onListenerConnected() { inst = this; onChange?.invoke() }
    override fun onListenerDisconnected() { if (inst === this) inst = null; onChange?.invoke() }
    override fun onNotificationPosted(sbn: StatusBarNotification?) { onChange?.invoke() }
    override fun onNotificationRemoved(sbn: StatusBarNotification?) { onChange?.invoke() }
    override fun onDestroy() { if (inst === this) inst = null; super.onDestroy() }
}
