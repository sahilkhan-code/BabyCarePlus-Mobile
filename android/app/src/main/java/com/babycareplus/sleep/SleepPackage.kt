package com.babycareplus.sleep

import com.facebook.react.*
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager

class SleepPackage : ReactPackage {

    override fun createNativeModules(reactContext: ReactApplicationContext)
            : List<NativeModule> {
        return listOf(SleepModule(reactContext))
    }

    override fun createViewManagers(reactContext: ReactApplicationContext)
            : List<ViewManager<*, *>> {
        return emptyList()
    }
}
