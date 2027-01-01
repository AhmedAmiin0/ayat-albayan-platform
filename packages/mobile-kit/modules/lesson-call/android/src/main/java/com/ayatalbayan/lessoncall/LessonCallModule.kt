package com.ayatalbayan.lessoncall

import android.content.Context
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** The JS side: packages/mobile-kit/src/push/lesson-call/lesson-call.native.adapter.ts. */
class LessonCallModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("LessonCall")

    Function("show") { params: RingParams ->
      LessonCallNotifier.show(context, Ring.from(params))
    }

    Function("cancel") { ringId: String ->
      LessonCallNotifier.cancel(context, ringId)
      LessonCallActivity.finishRing(ringId)
    }

    Function("canUseFullScreenIntent") { FullScreen.allowed(context) }

    Function("openFullScreenSettings") { FullScreen.openSettings(context) }

    Function("answer") { LessonCallActivity.shown()?.let { it.runOnUiThread { it.answer() } } }

    Function("decline") { LessonCallActivity.shown()?.let { it.runOnUiThread { it.decline() } } }

    Function("setCaptureBlocked") { blocked: Boolean -> SecureWindows.setBlocked(blocked) }
  }
}
