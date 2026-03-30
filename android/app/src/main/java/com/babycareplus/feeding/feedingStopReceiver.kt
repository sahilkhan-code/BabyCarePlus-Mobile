package com.babycareplus.feeding

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class FeedingStopReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val stopIntent = Intent(context, FeedingService::class.java)
        context.stopService(stopIntent)
    }
}
