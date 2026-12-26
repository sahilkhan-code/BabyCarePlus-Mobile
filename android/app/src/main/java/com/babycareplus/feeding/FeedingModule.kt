package com.babycareplus.feeding

import android.content.Intent
import com.facebook.react.bridge.*

class FeedingModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName() = "FeedingModule"

    // Freeze the inactive side at each switch. The service clock excludes pauses.
    private var splitSession = 0
    private var side = "LEFT"
    private var inactiveSeconds = 0

    @ReactMethod
    fun switchSide(sessionId: Int, next: String, promise: Promise) {
        if (FeedingService.isRunning && sessionId == splitSession &&
            sessionId == FeedingService.sessionId && next != side) {
            inactiveSeconds = FeedingService.runningSeconds - inactiveSeconds
            side = next
        }
        getCurrentTimer(promise)
    }

    @ReactMethod
    fun start(sessionId: Int, reminderMin: Int, firstSide: String) {
        splitSession = sessionId
        side = firstSide
        inactiveSeconds = 0
        launch(sessionId, reminderMin, -1)
    }

    @ReactMethod
    fun restore(sessionId: Int, seconds: Int, activeSide: String, inactive: Int, reminder: Int) {
        if (FeedingService.isRunning) return
        splitSession = sessionId
        side = activeSide
        inactiveSeconds = inactive.coerceIn(0, seconds)
        launch(sessionId, reminder, seconds)
    }

    private fun launch(sessionId: Int, reminderMin: Int, restored: Int) {
        val intent = Intent(reactContext, FeedingService::class.java)
        intent.putExtra("sessionId", sessionId)
        intent.putExtra("restored", restored)
        intent.putExtra("reminderMin", reminderMin)
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
            reactContext.startForegroundService(intent)
        } else {
            reactContext.startService(intent)
        }
    }

    @ReactMethod
    fun updateReminder(min: Int) {
        FeedingServiceHolder.service?.updateReminder(min)
    }

    @ReactMethod
    fun stop() {    
        val intent = Intent(reactContext, FeedingService::class.java)
        reactContext.stopService(intent)
    }

    @ReactMethod
    fun pause() {
        FeedingServiceHolder.service?.pauseTimer()
    }

    @ReactMethod
    fun resume() {
        FeedingServiceHolder.service?.resumeTimer()
    }

    @ReactMethod
    fun getCurrentTimer(promise: Promise) {
        val map = Arguments.createMap()
        val total = FeedingService.runningSeconds
        map.putInt("sessionId", FeedingService.sessionId)
        map.putInt("seconds", total)
        map.putInt("reminder", if (FeedingService.reminderSent) 0 else FeedingService.reminderMin)
        if (splitSession == FeedingService.sessionId && FeedingService.isRunning) {
            val other = inactiveSeconds.coerceIn(0, total)
            map.putString("side", side)
            map.putInt("left", if (side == "LEFT") total - other else other)
            map.putInt("right", if (side == "RIGHT") total - other else other)
        }
        map.putBoolean("running", FeedingService.isRunning)
        map.putBoolean("paused", FeedingService.isPaused)
        promise.resolve(map)
    }
}
