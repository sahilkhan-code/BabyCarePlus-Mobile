package com.babycareplus.feeding

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class FeedingPauseReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        FeedingServiceHolder.service?.pauseTimer()
    }
}
