import { phoneTz } from '@ab/mobile-kit';
import { useNativeRoom, type BackSource } from '@ab/mobile-kit/room';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import {
  NOTICES,
  meetingJoinFor,
  meetingNotice,
  parseMeetingParams,
} from './family-meeting-route.helpers';

export function useFamilyMeetingRoute() {
  const link = parseMeetingParams(useLocalSearchParams());
  const native = useNativeRoom();
  const navigation = useNavigation();
  const backSource: BackSource = (listener) => navigation.addListener('beforeRemove', listener);
  const notice = meetingNotice(link, native);
  const platform = native.data ?? null;
  const room =
    link && platform && !notice
      ? {
          platform,
          target: { kind: 'meeting', id: link.meetingId } as const,
          fetchJoin: meetingJoinFor(link.studentId),
          // The chat's clock: its card and its bar tell the meeting's start on it.
          tz: phoneTz(),
        }
      : null;
  return { notice: NOTICES[notice ?? 'missing'], room, backSource };
}
