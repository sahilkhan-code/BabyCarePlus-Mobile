package com.babycareplus.sleep

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class SleepStopReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val stopIntent = Intent(context, SleepService::class.java)
        context.stopService(stopIntent)
    }
}
