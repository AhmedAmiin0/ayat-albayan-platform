package com.ayatalbayan.lessoncall

import android.app.Activity
import android.app.Application
import android.content.Context
import android.content.pm.PackageManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Window
import android.view.WindowManager
import androidx.fragment.app.DialogFragment
import androidx.fragment.app.Fragment
import androidx.fragment.app.FragmentActivity
import androidx.fragment.app.FragmentManager
import expo.modules.core.interfaces.ApplicationLifecycleListener
import java.lang.ref.WeakReference

/**
 * FLAG_SECURE on every window of an app whose manifest has the SECURE_WINDOWS meta-data (only the
 * family app's config sets it): screenshots, recordings and screen shares of it come out black.
 * Each activity gets the flag in onCreate, before its first frame, so an activity Android
 * rebuilds (font scale, display size, locale, «Don't keep activities») is secure again; the lesson
 * call and the full-screen video are activities of the process too. RN Modals copy the flag from
 * their activity; Alert dialogs get it here. JS lifts the block for a test profile viewing a test
 * child (docs/56 `screen_capture`) with setBlocked(false); that choice outlives a rebuilt activity,
 * and a new process starts blocked again.
 */
internal object SecureWindows : Application.ActivityLifecycleCallbacks {
  private const val SWITCH = "com.ayatalbayan.lessoncall.SECURE_WINDOWS"
  private const val FLAG = WindowManager.LayoutParams.FLAG_SECURE
  private val main = Handler(Looper.getMainLooper())
  private val live = mutableListOf<WeakReference<Activity>>()

  @Volatile private var blocked = false

  val starter = object : ApplicationLifecycleListener {
    override fun onCreate(application: Application) {
      if (!switchedOn(application)) return
      blocked = true
      application.registerActivityLifecycleCallbacks(this@SecureWindows)
    }
  }

  /** From JS (LessonCallModule.setCaptureBlocked): the open activities and every later one. */
  fun setBlocked(value: Boolean) {
    blocked = value
    main.post { live.mapNotNull { it.get() }.forEach { apply(it.window) } }
  }

  private fun apply(window: Window?) {
    if (blocked) window?.addFlags(FLAG) else window?.clearFlags(FLAG)
  }

  private fun switchedOn(context: Context): Boolean = runCatching {
    val info = context.packageManager.getApplicationInfo(
      context.packageName,
      PackageManager.GET_META_DATA,
    )
    info.metaData?.getBoolean(SWITCH, false) ?: false
  }.getOrDefault(false)

  private val dialogs = object : FragmentManager.FragmentLifecycleCallbacks() {
    override fun onFragmentStarted(manager: FragmentManager, fragment: Fragment) {
      (fragment as? DialogFragment)?.dialog?.window?.let { apply(it) }
    }
  }

  override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) {
    live.add(WeakReference(activity))
    apply(activity.window)
    val fragments = (activity as? FragmentActivity)?.supportFragmentManager
    fragments?.registerFragmentLifecycleCallbacks(dialogs, true)
  }

  override fun onActivityDestroyed(activity: Activity) {
    live.removeAll { it.get() == null || it.get() === activity }
  }

  override fun onActivityStarted(activity: Activity) = Unit

  override fun onActivityResumed(activity: Activity) = Unit

  override fun onActivityPaused(activity: Activity) = Unit

  override fun onActivityStopped(activity: Activity) = Unit

  override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit
}
