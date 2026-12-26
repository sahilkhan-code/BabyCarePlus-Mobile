package com.babycareplus.feeding

import android.app.*
import com.babycareplus.ElapsedTimer
import android.content.Intent
import android.os.*
import androidx.core.app.NotificationCompat
import kotlinx.coroutines.*
import com.babycareplus.R
import com.babycareplus.MainActivity

class FeedingService : Service() {

    private val channelId = "feeding_channel"
    private val notifId = 2222

    private lateinit var timer: ElapsedTimer
    private val seconds get() = timer.seconds()
    private val paused get() = isPaused
    private var job: Job? = null

    companion object {
        var sessionId: Int = 0
        val runningSeconds: Int get() = if (isRunning) FeedingServiceHolder.service?.seconds ?: 0 else 0
        @Volatile var isRunning: Boolean = false
        @Volatile var isPaused: Boolean = false

        var reminderMin: Int = 0
        var reminderSent: Boolean = false
        var longFeedAlertSent: Boolean = false
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        FeedingServiceHolder.service = this
        createChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val sId = intent?.getIntExtra("sessionId", 0) ?: 0
        val reminderFromIntent = intent?.getIntExtra("reminderMin", 0) ?: 0
        if (sId == 0 && job == null) {
            stopSelf()
            return START_NOT_STICKY
        }
        if (sId != 0) {
            sessionId = sId
        }
        if (reminderFromIntent > 0) {
            updateReminder(reminderFromIntent)
        }

        if (job == null) {
            startTimer(intent?.getIntExtra("restored", -1) ?: -1)
        }

        return START_STICKY
    }

    /* ---------------- START TIMER ---------------- */

    private fun startTimer(restored: Int) {

        timer = ElapsedTimer(SystemClock::elapsedRealtime)
        if (restored >= 0) timer.restorePaused(restored)
        longFeedAlertSent = restored >= 3600
        isPaused = restored >= 0
        isRunning = true
        startForeground(notifId, buildNotification(format()))

        job = CoroutineScope(Dispatchers.Default).launch {
            while (true) {
                delay(1000)

                if (paused) continue

                updateNotification()

                /* 🔥 ONE-TIME SWITCH REMINDER */
                if (reminderMin > 0 && !reminderSent) {
                    if (seconds >= reminderMin * 60) {
                        sendReminder()
                        reminderSent = true
                    }
                }

                /* 🔥 ONE-TIME LONG FEED SAFETY (60 min) */
                if (!longFeedAlertSent && seconds >= 3600) {
                    longFeedAlertSent = true
                    pauseTimer()
                    sendLongFeedWarning()
                }
            }
        }
    }

    /* ---------------- UPDATE REMINDER ---------------- */

    fun updateReminder(newMin: Int) {
        reminderMin = newMin
        reminderSent = false
    }

    /* ---------------- FORMAT ---------------- */

    private fun format(): String {
        val elapsed = seconds
        val m = elapsed / 60
        val s = elapsed % 60
        return String.format("%02d:%02d", m, s)
    }

    /* ---------------- NOTIFICATION ---------------- */

    private fun buildNotification(time: String): Notification {

        val openIntent = Intent(this, MainActivity::class.java)
        val pOpen = PendingIntent.getActivity(
            this,
            0,
            openIntent,
            PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(this, channelId)
            .setContentTitle(if (paused) "Feeding paused" else "Feeding in progress")
            .setContentText("Duration: $time")
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentIntent(pOpen)
            .addAction(0, "Open app", pOpen)
            .setOngoing(true)
            .setAutoCancel(false)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()
    }

    private fun updateNotification() {
        val manager = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
        manager.notify(notifId, buildNotification(format()))
    }

    /* ---------------- SWITCH REMINDER ---------------- */

    private fun sendReminder() {
        val manager = getSystemService(NOTIFICATION_SERVICE) as NotificationManager

        val notif = NotificationCompat.Builder(this, channelId)
            .setContentTitle("Switch feeding side")
            .setContentText("Time to switch breast side")
            .setSmallIcon(R.mipmap.ic_launcher)
            .setAutoCancel(true)
            .build()

        manager.notify((1000..9999).random(), notif)
    }

    /* ---------------- LONG FEED WARNING ---------------- */

    private fun sendLongFeedWarning() {
        val manager = getSystemService(NOTIFICATION_SERVICE) as NotificationManager

        val notif = NotificationCompat.Builder(this, channelId)
            .setContentTitle("Feeding paused")
            .setContentText("60 minutes reached. Open Nursing to save or resume.")
            .setSmallIcon(R.mipmap.ic_launcher)
            .setAutoCancel(true)
            .build()

        manager.notify(9999, notif)
    }

    /* ---------------- CHANNEL ---------------- */

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val chan = NotificationChannel(
                channelId,
                "Feeding Timer",
                NotificationManager.IMPORTANCE_HIGH
            )
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(chan)
        }
    }

    /* ---------------- PAUSE ---------------- */

    fun pauseTimer() {
        if (!isRunning) return
        timer.pause()
        isPaused = true
        updateNotification()
    }

    /* ---------------- RESUME ---------------- */

    fun resumeTimer() {
        if (!isRunning) return
        if (longFeedAlertSent) getSystemService(NotificationManager::class.java).cancel(9999)
        timer.resume()
        isPaused = false
        updateNotification()
    }

    /* ---------------- DESTROY ---------------- */

    override fun onDestroy() {
        job?.cancel()
        FeedingServiceHolder.service = null
        isRunning = false
        isPaused = false
        sessionId = 0
        reminderMin = 0
        reminderSent = false
        if (longFeedAlertSent) getSystemService(NotificationManager::class.java).cancel(9999)
        longFeedAlertSent = false
        super.onDestroy()
    }
}
