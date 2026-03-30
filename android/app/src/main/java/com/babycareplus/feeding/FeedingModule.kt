package com.babycareplus.feeding

import android.content.Intent
import com.facebook.react.bridge.*

class FeedingModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName() = "FeedingModule"

    @ReactMethod
    fun start(sessionId: Int, reminderMin: Int) {
        val intent = Intent(reactContext, FeedingService::class.java)
        intent.putExtra("sessionId", sessionId)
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
    map.putInt("sessionId", FeedingService.sessionId)
    map.putInt("seconds", FeedingService.runningSeconds)
    map.putBoolean("running", FeedingService.isRunning)
    map.putBoolean("paused", FeedingService.isPaused)
    promise.resolve(map)
}

}
