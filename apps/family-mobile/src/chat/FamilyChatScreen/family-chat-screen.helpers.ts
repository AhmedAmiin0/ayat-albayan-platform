import type { ZoomPhotoProps } from '@ab/mobile-kit';
import { FAMILY_WEB_ORIGIN, type ResourceRef } from '@ab/client-core';
import type { QueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Linking } from 'react-native';
import { backToRunningRoom } from '@ab/mobile-kit/room';
import { openAlert } from '@/nav';
import { portalResources } from '@/portal';
import { meetingHref } from '@/room';
import { openFile } from '@/ui';

interface MeetingOpen {
  studentId: string;
  meetingId: string;
  /** Lessons open inside the app (the setting on, LiveKit in this binary). */
  inApp: boolean;
}

type Way = 'room' | 'browser';

/** A child's chat on the family web, whose card opens the meeting where the app has no room. */
const familyChatUrl = (studentId: string): string =>
  `${FAMILY_WEB_ORIGIN}/children/${encodeURIComponent(studentId)}?tab=chat`;

const MEETING_WAY: Readonly<Record<Way, (open: MeetingOpen) => void>> = {
  room: (open) => {
    if (!backToRunningRoom()) router.push(meetingHref(open));
  },
  browser: (open) => void Linking.openURL(familyChatUrl(open.studentId)).catch(() => undefined),
};

/**
 * An invite card's meeting: the in-app room while lessons open in the app, else the web page. Over
 * a running room it returns to that room.
 */
export const openMeeting = (open: MeetingOpen): void =>
  MEETING_WAY[open.inApp ? 'room' : 'browser'](open);

/** Into the lesson the way a lesson-started push goes (the in-app room, else the child's page). */
export const enterLesson = (studentId: string, lessonId: string): void =>
  openAlert({ screen: 'live', studentId, lessonId });

/**
 * A resource card's signed link, read from its lesson's list: a picture opens in the app's viewer,
 * anything else in the phone's own app.
 */
export async function openResource(
  client: QueryClient,
  ref: ResourceRef & { studentId: string },
  show: (picture: ZoomPhotoProps) => void,
): Promise<void> {
  const ids = { studentId: ref.studentId, lessonId: ref.lessonId };
  const list = await client.query(portalResources.portalListQuery(ids));
  const item = list.items.find((i) => i.id === ref.resourceId);
  if (!item?.url) throw new Error('resource_gone');
  await openFile({ url: item.url, mime: item.mime, title: item.title }, show);
}
