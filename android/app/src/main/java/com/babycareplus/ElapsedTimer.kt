package com.babycareplus

// Android elapsedRealtime includes deep sleep and ignores changes to the wall clock.
internal class ElapsedTimer(private val now: () -> Long) {
    private var started = now()
    private var accumulated = 0L
    private var paused = false

    @Synchronized fun restorePaused(seconds: Int) {
        accumulated = seconds.coerceAtLeast(0) * 1000L
        paused = true
    }

    @Synchronized fun seconds(): Int {
        val active = if (paused) 0L else now() - started
        return ((accumulated + active) / 1000L).toInt()
    }

    @Synchronized fun pause() {
        if (paused) return
        accumulated += now() - started
        paused = true
    }

    @Synchronized fun resume() {
        if (!paused) return
        started = now()
        paused = false
    }
}
