package com.ayatalbayan.lessoncall

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ContentResolver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.Person

/**
 * The ringing CallStyle notification (docs/79 §5). Its full-screen intent opens LessonCallActivity
 * over the lock screen; without the Android 14+ permission it rings as a heads-up with the same two
 * buttons. The ring id is the tag: the same ring posted again only updates it.
 */
internal object LessonCallNotifier {
  private const val CHANNEL = "lesson_call"
  private const val NOTIFICATION_ID = 7_919
  private val VIBRATION = longArrayOf(0, 800, 600, 800, 600, 800)

  fun show(context: Context, ring: Ring) {
    ensureChannel(context, ring.channelName)
    val manager = NotificationManagerCompat.from(context)
    if (!manager.areNotificationsEnabled()) return
    try {
      manager.notify(ring.id, NOTIFICATION_ID, build(context, ring))
    } catch (_: SecurityException) {
      // POST_NOTIFICATIONS revoked between the check and the post: nothing can ring.
    }
  }

  fun cancel(context: Context, ringId: String) {
    NotificationManagerCompat.from(context).cancel(ringId, NOTIFICATION_ID)
  }

  private fun soundOf(context: Context): Uri =
    Uri.parse("${ContentResolver.SCHEME_ANDROID_RESOURCE}://${context.packageName}/raw/lesson_ring")

  private fun ensureChannel(context: Context, name: String) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = context.getSystemService(NotificationManager::class.java) ?: return
    val audio = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()
    val channel = NotificationChannel(CHANNEL, name, NotificationManager.IMPORTANCE_HIGH).apply {
      setSound(soundOf(context), audio)
      enableVibration(true)
      vibrationPattern = VIBRATION
      lockscreenVisibility = Notification.VISIBILITY_PUBLIC
    }
    manager.createNotificationChannel(channel)
  }

  private fun build(context: Context, ring: Ring): Notification {
    val caller = Person.Builder().setName(ring.callerName).setImportant(true).build()
    val style = NotificationCompat.CallStyle.forIncomingCall(
      caller,
      declineIntent(context, ring),
      activityIntent(context, ring, LessonCallActivity.ACTION_ANSWER),
    )
    val fullScreen = activityIntent(context, ring, LessonCallActivity.ACTION_SHOW)
    val notification = NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(context.applicationInfo.icon)
      .setContentTitle(ring.title)
      .setContentText(ring.body)
      .setStyle(style)
      .setCategory(NotificationCompat.CATEGORY_CALL)
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setTimeoutAfter(ring.ringSeconds * 1_000L)
      .setSound(soundOf(context))
      .setVibrate(VIBRATION)
      .setContentIntent(fullScreen)
      .setFullScreenIntent(fullScreen, true)
      .build()
    notification.flags = notification.flags or Notification.FLAG_INSISTENT
    return notification
  }

  private const val FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

  /** The answer button opens the activity itself: Android 12+ blocks trampolines from receivers. */
  private fun activityIntent(context: Context, ring: Ring, action: String): PendingIntent {
    val intent = Intent(context, LessonCallActivity::class.java)
      .setAction(action)
      .putExtras(ring.toBundle())
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    return PendingIntent.getActivity(context, requestCode(ring, action), intent, FLAGS)
  }

  private fun declineIntent(context: Context, ring: Ring): PendingIntent {
    val intent = Intent(context, LessonCallDeclineReceiver::class.java)
      .setAction(LessonCallActivity.ACTION_DECLINE)
      .putExtras(ring.toBundle())
    val code = requestCode(ring, LessonCallActivity.ACTION_DECLINE)
    return PendingIntent.getBroadcast(context, code, intent, FLAGS)
  }

  private fun requestCode(ring: Ring, action: String) = (ring.id + action).hashCode()
}
