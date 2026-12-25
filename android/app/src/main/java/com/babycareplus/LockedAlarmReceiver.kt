package com.babycareplus

import android.Manifest
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.UserManager

class LockedAlarmReceiver : BroadcastReceiver() {
    companion object {
        private const val FIRE = "com.babycareplus.LOCKED_ALARM"

        // No titles, message bodies, account IDs or record IDs in device-protected storage.
        private fun storage(context: Context) = context.createDeviceProtectedStorageContext()
            .getSharedPreferences("locked_alarm_times", Context.MODE_PRIVATE)

        fun update(context: Context, id: String, channel: String, at: Long) {
            val prefs = storage(context)
            val key = id.hashCode().toString()
            val now = System.currentTimeMillis()
            val editor = prefs.edit()
            for ((name, value) in prefs.all) {
                if (value !is Long || kotlin.math.abs(value) <= now) editor.remove(name)
            }
            // The sign distinguishes the two existing notification channels.
            if (at > now) editor.putLong(key, if (channel == "general") -at else at)
            else editor.remove(key)
            check(editor.commit())
        }

        fun clear(context: Context) {
            check(storage(context).edit().clear().commit())
        }

        private fun alarmIntent(context: Context, key: String): PendingIntent {
            val intent = Intent(context, LockedAlarmReceiver::class.java)
                .setAction(FIRE).putExtra("key", key)
            return PendingIntent.getBroadcast(context, key.toInt(), intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        val unlocked = context.getSystemService(UserManager::class.java)?.isUserUnlocked ?: return
        val prefs = storage(context)
        if (intent.action == FIRE) {
            if (unlocked) return
            val key = intent.getStringExtra("key") ?: return
            val value = prefs.getLong(key, 0)
            if (value == 0L || kotlin.math.abs(value) > System.currentTimeMillis()) return
            if (Build.VERSION.SDK_INT >= 33 &&
                context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
            val channel = if (value < 0) "general" else "reminders"
            val notifications = context.getSystemService(NotificationManager::class.java) ?: return
            if (!notifications.areNotificationsEnabled()) return
            if (Build.VERSION.SDK_INT >= 26 && notifications.getNotificationChannel(channel) == null) return
            @Suppress("DEPRECATION")
            val builder = if (Build.VERSION.SDK_INT >= 26) Notification.Builder(context, channel)
                else Notification.Builder(context).setDefaults(Notification.DEFAULT_ALL)
            val notification = builder.setSmallIcon(context.applicationInfo.icon)
                .setContentTitle("Scheduled reminder")
                .setContentText("Unlock your phone and open the app to check your reminders.")
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setAutoCancel(true).build()
            // Match Notifee's Android ID so its unlocked content replaces the generic alert.
            notifications.notify(key.toInt(), notification)
            return
        }
        if (intent.action != Intent.ACTION_LOCKED_BOOT_COMPLETED && intent.action != Intent.ACTION_BOOT_COMPLETED) return
        val manager = context.getSystemService(AlarmManager::class.java) ?: return
        for ((key, value) in prefs.all) {
            if (value !is Long || key.toIntOrNull() == null) continue
            val at = kotlin.math.abs(value)
            if (at <= System.currentTimeMillis()) continue
            val token = alarmIntent(context, key)
            if (unlocked) {
                // Notifee owns normal reminders after the first unlock.
                manager.cancel(token)
                continue
            }
            try {
                if (Build.VERSION.SDK_INT < 31 || manager.canScheduleExactAlarms()) {
                    manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, token)
                } else {
                    manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, token)
                }
            } catch (_: SecurityException) {
                manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, token)
            }
        }
    }
}
