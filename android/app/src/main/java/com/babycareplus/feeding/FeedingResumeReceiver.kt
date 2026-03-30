package com.babycareplus.feeding

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class FeedingResumeReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        FeedingServiceHolder.service?.resumeTimer()
    }
}
