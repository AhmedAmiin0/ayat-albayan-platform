package com.ayatalbayan.lessoncall

import android.content.Context
import expo.modules.core.interfaces.ApplicationLifecycleListener
import expo.modules.core.interfaces.Package

/** Expo autolinking finds this class by its name: it installs SecureWindows when the app starts. */
class SecureWindowsPackage : Package {
  override fun createApplicationLifecycleListeners(
    context: Context,
  ): List<ApplicationLifecycleListener> = listOf(SecureWindows.starter)
}
