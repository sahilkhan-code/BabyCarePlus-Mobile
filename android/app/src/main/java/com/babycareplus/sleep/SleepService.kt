package com.babycareplus.sleep

import android.app.*
import com.babycareplus.ElapsedTimer
import android.content.Intent
import android.os.*
import androidx.core.app.NotificationCompat
import kotlinx.coroutines.*
import com.babycareplus.R
import com.babycareplus.MainActivity

class SleepService : Service() {

    private val channelId = "sleep_channel"
    private val notifId = 3333

    private lateinit var timer: ElapsedTimer
    private val seconds get() = timer.seconds()
    private val paused get() = isPaused
    private var job: Job? = null

    companion object {
        var sessionId: Int = 0
        val runningSeconds: Int get() = if (isRunning) SleepServiceHolder.service?.seconds ?: 0 else 0
        @Volatile var isRunning: Boolean = false
        @Volatile var isPaused: Boolean = false
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        SleepServiceHolder.service = this
        createChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val sId = intent?.getIntExtra("sessionId", 0) ?: 0
        if (sId == 0 && job == null) {
            stopSelf()
            return START_NOT_STICKY
        }
        if (sId != 0) {
            sessionId = sId
        }

        if (job == null) {
            startTimer()
        }
        return START_STICKY
    }

    private fun startTimer() {
        timer = ElapsedTimer(SystemClock::elapsedRealtime)
        isPaused = false
        isRunning = true
        startForeground(notifId, buildNotification("00:00:00"))

        job = CoroutineScope(Dispatchers.Default).launch {
            while (true) {
                delay(1000)
                if (paused) continue

                updateNotification()
            }
        }
    }

    private fun format(): String {
        val elapsed = seconds
        val h = elapsed / 3600
        val m = (elapsed % 3600) / 60
        val s = elapsed % 60
        return String.format("%02d:%02d:%02d", h, m, s)
    }

    private fun buildNotification(time: String): Notification {
        val openIntent = Intent(this, MainActivity::class.java)
        val pOpen = PendingIntent.getActivity(
            this,
            1,
            openIntent,
            PendingIntent.FLAG_IMMUTABLE
        )

        val stopIntent = Intent(this, SleepStopReceiver::class.java)
        val pStop = PendingIntent.getBroadcast(
            this,
            2,
            stopIntent,
            PendingIntent.FLAG_IMMUTABLE
        )

        return NotificationCompat.Builder(this, channelId)
            .setContentTitle(if (paused) "Sleep tracking paused" else "Sleep tracking in progress")
            .setContentText("Duration: $time")
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentIntent(pOpen)
            .addAction(0, "STOP", pStop)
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

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val chan = NotificationChannel(
                channelId,
                "Sleep Timer",
                NotificationManager.IMPORTANCE_HIGH
            )
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(chan)
        }
    }

    fun pauseTimer() {
        if (!isRunning) return
        timer.pause()
        isPaused = true
        updateNotification()
    }

    fun resumeTimer() {
        if (!isRunning) return
        timer.resume()
        isPaused = false
        updateNotification()
    }

    override fun onDestroy() {
        job?.cancel()
        SleepServiceHolder.service = null
        isRunning = false
        isPaused = false
        sessionId = 0
        super.onDestroy()
    }
}
