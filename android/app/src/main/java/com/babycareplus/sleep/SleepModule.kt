package com.babycareplus.sleep

import android.content.Intent
import com.facebook.react.bridge.*

class SleepModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName() = "SleepModule"

    @ReactMethod
    fun start(sessionId: Int) {
        val intent = Intent(reactContext, SleepService::class.java)
        intent.putExtra("sessionId", sessionId)
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
            reactContext.startForegroundService(intent)
        } else {
            reactContext.startService(intent)
        }
    }

    @ReactMethod
    fun stop() {
        val intent = Intent(reactContext, SleepService::class.java)
        reactContext.stopService(intent)
    }

    @ReactMethod
    fun pause() {
        SleepServiceHolder.service?.pauseTimer()
    }

    @ReactMethod
    fun resume() {
        SleepServiceHolder.service?.resumeTimer()
    }

    @ReactMethod
    fun getCurrentTimer(promise: Promise) {
        val map = Arguments.createMap()
        map.putInt("sessionId", SleepService.sessionId)
        map.putInt("seconds", SleepService.runningSeconds)
        map.putBoolean("running", SleepService.isRunning)
        map.putBoolean("paused", SleepService.isPaused)
        promise.resolve(map)
    }
}
