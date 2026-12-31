import { FAMILY_WEB_ORIGIN, type WayIn } from '@ab/client-core';
import type { PortalMeetingRef } from '@ab/shared';
import { backToRunningRoom } from '@ab/mobile-kit/room';
import { router } from 'expo-router';
import { Linking } from 'react-native';
import { meetingHref } from './FamilyMeetingRoute';

interface MeetingOpen extends PortalMeetingRef {
  /** Lessons open inside the app (the setting on, LiveKit in this binary). */
  inApp: boolean;
}

/** A child's chat on the family web, whose card opens the meeting where the app has no room. */
const familyChatUrl = (studentId: string): string =>
  `${FAMILY_WEB_ORIGIN}/children/${encodeURIComponent(studentId)}?tab=chat`;

const MEETING_WAY: Readonly<Record<WayIn, (open: MeetingOpen) => Promise<void>>> = {
  // navigate, not push: a second tap while its room opens stays on that one screen.
  room: (open) => {
    if (!backToRunningRoom()) router.navigate(meetingHref(open));
    return Promise.resolve();
  },
  link: async (open) => {
    await Linking.openURL(familyChatUrl(open.studentId));
  },
};

/**
 * A meeting from its card, its bar or its notice: the in-app room while lessons open in the app,
 * else the web page. Over a running room it returns to that room.
 * Rejects when no browser opened.
 */
export const openMeeting = (open: MeetingOpen): Promise<void> =>
  MEETING_WAY[open.inApp ? 'room' : 'link'](open);
