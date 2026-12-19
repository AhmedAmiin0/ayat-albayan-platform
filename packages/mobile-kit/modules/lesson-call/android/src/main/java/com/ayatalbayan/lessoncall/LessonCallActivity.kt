package com.ayatalbayan.lessoncall

import android.app.KeyguardManager
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.WindowManager
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultReactActivityDelegate
import java.lang.ref.WeakReference

/**
 * The call over the lock screen (docs/79 §4): it mounts only the RN component `LessonCall`
 * (registerLessonCallRoot), never the app's router, so nothing else shows while the phone is
 * locked. Answer unlocks, then opens the room's deep link in the app's main activity.
 */
class LessonCallActivity : ReactActivity() {
  private val ring: Ring? get() = Ring.from(intent?.extras)
  private val timeout = Handler(Looper.getMainLooper())

  override fun getMainComponentName(): String = COMPONENT

  override fun createReactActivityDelegate(): ReactActivityDelegate =
    object : DefaultReactActivityDelegate(this, COMPONENT, true) {
      override fun getLaunchOptions(): Bundle? = ring?.props
    }

  override fun onCreate(savedInstanceState: Bundle?) {
    showOverLockScreen()
    super.onCreate(null)
    current = WeakReference(this)
    val ring = ring ?: return finish()
    timeout.postDelayed({ finish() }, ring.ringSeconds * 1_000L)
    if (intent.action == ACTION_ANSWER) answer()
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    if (intent.action == ACTION_ANSWER) answer()
  }

  override fun onDestroy() {
    timeout.removeCallbacksAndMessages(null)
    if (current?.get() === this) current = null
    super.onDestroy()
  }

  fun answer() {
    val ring = ring ?: return finish()
    LessonCallNotifier.cancel(this, ring.id)
    RingPost.inBackground(ring.answerUrl, ring.token)
    afterUnlock {
      openRoom(ring.url)
      finish()
    }
  }

  fun decline() {
    val ring = ring ?: return finish()
    LessonCallNotifier.cancel(this, ring.id)
    RingPost.inBackground(ring.declineUrl, ring.token)
    finish()
  }

  private fun afterUnlock(next: () -> Unit) {
    val keyguard = getSystemService(KeyguardManager::class.java)
    val locked = keyguard?.isKeyguardLocked ?: false
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || !locked) return next()
    keyguard?.requestDismissKeyguard(this, object : KeyguardManager.KeyguardDismissCallback() {
      override fun onDismissSucceeded() = next()
    })
  }

  private fun openRoom(url: String) {
    val launch = packageManager.getLaunchIntentForPackage(packageName) ?: Intent()
    launch.action = Intent.ACTION_VIEW
    launch.data = Uri.parse(url)
    launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    startActivity(launch)
  }

  private fun showOverLockScreen() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
      return
    }
    window.addFlags(PRE_27_FLAGS)
  }

  companion object {
    const val ACTION_SHOW = "com.ayatalbayan.lessoncall.SHOW"
    const val ACTION_ANSWER = "com.ayatalbayan.lessoncall.ANSWER"
    const val ACTION_DECLINE = "com.ayatalbayan.lessoncall.DECLINE"
    private const val COMPONENT = "LessonCall"

    /** Before Android 8.1 the window flags do what showWhenLocked and turnScreenOn do. */
    private val PRE_27_FLAGS = WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
      WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
      WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON

    private var current: WeakReference<LessonCallActivity>? = null

    /** The call on screen, for the module's answer and decline. */
    fun shown(): LessonCallActivity? = current?.get()

    /** A cancel (answered elsewhere, the caller left, the lesson ended) closes the call screen. */
    fun finishRing(ringId: String) {
      val activity = shown() ?: return
      if (activity.ring?.id == ringId) activity.runOnUiThread { activity.finish() }
    }
  }
}
