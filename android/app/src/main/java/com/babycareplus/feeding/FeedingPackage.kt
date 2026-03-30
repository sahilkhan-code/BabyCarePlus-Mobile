package com.babycareplus.feeding

import com.facebook.react.*
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager

class FeedingPackage : ReactPackage {

    override fun createNativeModules(reactContext: ReactApplicationContext)
            : List<NativeModule> {
        return listOf(FeedingModule(reactContext))
    }

    override fun createViewManagers(reactContext: ReactApplicationContext)
            : List<ViewManager<*, *>> {
        return emptyList()
    }
}
