package com.babycareplus

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager

class LockedAlarmPackage : ReactPackage {
    override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
        listOf(LockedAlarmModule(context))
    override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> =
        emptyList()
}

class LockedAlarmModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {
    override fun getName() = "LockedAlarms"

    @ReactMethod
    fun update(id: String, channel: String, timestamp: Double, promise: Promise) {
        try {
            LockedAlarmReceiver.update(context, id, channel, timestamp.toLong())
            promise.resolve(null)
        } catch (error: Exception) {
            promise.reject("E_LOCKED_ALARM", error)
        }
    }

    @ReactMethod
    fun clear(promise: Promise) {
        try {
            LockedAlarmReceiver.clear(context)
            promise.resolve(null)
        } catch (error: Exception) {
            promise.reject("E_LOCKED_ALARM", error)
        }
    }
}
