package com.ayatalbayan.lessoncall

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** The notification's decline button: stops the ringing and tells the caller, with no app UI. */
class LessonCallDeclineReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val ring = Ring.from(intent.extras) ?: return
    LessonCallNotifier.cancel(context, ring.id)
    LessonCallActivity.finishRing(ring.id)
    val pending = goAsync()
    RingPost.inBackground(ring.declineUrl, ring.token) { pending.finish() }
  }
}
