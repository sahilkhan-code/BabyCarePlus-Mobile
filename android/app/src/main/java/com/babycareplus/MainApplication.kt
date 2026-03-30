package com.babycareplus

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.babycareplus.feeding.FeedingPackage
import com.babycareplus.sleep.SleepPackage

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList = PackageList(this).packages.apply {
        add(FeedingPackage())
        add(SleepPackage())
      }
    )
  }

  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
  }
}
