package com.ayatalbayan.lessoncall

import android.os.Bundle
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

/** What JS hands `show` (packages/mobile-kit/src/push/lesson-call: ShowCallParams). */
class RingParams : Record {
  @Field val ringId: String = ""
  @Field val url: String = ""
  @Field val declineUrl: String = ""
  @Field val answerUrl: String = ""
  @Field val token: String = ""
  @Field val title: String = ""
  @Field val body: String = ""
  @Field val channelName: String = ""
  @Field val callerName: String = ""
  @Field val ringSeconds: Int = 30
  /** The launch props of the RN `LessonCall` screen, all strings (the screen parses them). */
  @Field val props: Map<String, String> = emptyMap()
}

/** One ring, carried in the intents of the notification, the activity and the receiver. */
internal data class Ring(
  val id: String,
  val url: String,
  val declineUrl: String,
  val answerUrl: String,
  val token: String,
  val title: String,
  val body: String,
  val channelName: String,
  val callerName: String,
  val ringSeconds: Int,
  val props: Bundle,
) {
  fun toBundle(): Bundle = Bundle().apply {
    putString(ID, id)
    putString(URL, url)
    putString(DECLINE, declineUrl)
    putString(ANSWER, answerUrl)
    putString(TOKEN, token)
    putString(TITLE, title)
    putString(BODY, body)
    putString(CHANNEL, channelName)
    putString(CALLER, callerName)
    putInt(SECONDS, ringSeconds)
    putBundle(PROPS, props)
  }

  companion object {
    private const val ID = "lessonCall.ringId"
    private const val URL = "lessonCall.url"
    private const val DECLINE = "lessonCall.declineUrl"
    private const val ANSWER = "lessonCall.answerUrl"
    private const val TOKEN = "lessonCall.token"
    private const val TITLE = "lessonCall.title"
    private const val BODY = "lessonCall.body"
    private const val CHANNEL = "lessonCall.channelName"
    private const val CALLER = "lessonCall.callerName"
    private const val SECONDS = "lessonCall.ringSeconds"
    private const val PROPS = "lessonCall.props"

    fun from(params: RingParams) = Ring(
      id = params.ringId,
      url = params.url,
      declineUrl = params.declineUrl,
      answerUrl = params.answerUrl,
      token = params.token,
      title = params.title,
      body = params.body,
      channelName = params.channelName,
      callerName = params.callerName,
      ringSeconds = params.ringSeconds,
      props = Bundle().apply { params.props.forEach { (key, value) -> putString(key, value) } },
    )

    /** Null for an intent that carries no ring (a stale or foreign one). */
    fun from(extras: Bundle?): Ring? {
      val id = extras?.getString(ID) ?: return null
      return Ring(
        id = id,
        url = extras.getString(URL).orEmpty(),
        declineUrl = extras.getString(DECLINE).orEmpty(),
        answerUrl = extras.getString(ANSWER).orEmpty(),
        token = extras.getString(TOKEN).orEmpty(),
        title = extras.getString(TITLE).orEmpty(),
        body = extras.getString(BODY).orEmpty(),
        channelName = extras.getString(CHANNEL).orEmpty(),
        callerName = extras.getString(CALLER).orEmpty(),
        ringSeconds = extras.getInt(SECONDS, 30),
        props = extras.getBundle(PROPS) ?: Bundle(),
      )
    }
  }
}
