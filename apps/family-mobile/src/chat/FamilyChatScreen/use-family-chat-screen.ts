import { cardOpener, forgetFailures, type ResourceRef } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { phoneTz, t } from '@ab/mobile-kit';
import { useDeviceChannelMedia } from '@ab/mobile-kit/channel/media';
import { studentOf, useFamilyClock, usePortalMe } from '@/portal';
import { openMeeting, useRoomsInApp } from '@/room';
import { usePicture } from '@/ui';
import { openResource } from './family-chat-screen.helpers';
import { useChatJoin } from './use-chat-join';

/**
 * The child's chat (docs/72 Part 7 items 3, 4, 6, 8): the kit's lesson bar on the student's clock,
 * an invite card's meeting and a resource card's file; the last of them that failed says so. The
 * meeting bar's start is on the thread's clock (phoneTz), as the invite card's below it.
 */
export function useFamilyChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const media = useDeviceChannelMedia();
  const viewer = useFamilyClock();
  const tz = studentOf(usePortalMe().data, id)?.tz ?? viewer.tz;
  const inApp = useRoomsInApp();
  const client = useQueryClient();
  const { picture, show, close } = usePicture();
  const lesson = useChatJoin(id);
  const resource = useMutation({
    mutationFn: (ref: ResourceRef) => openResource(client, { ...ref, studentId: id }, show),
  });
  const meeting = useMutation({
    mutationFn: (meetingId: string) => openMeeting({ studentId: id, meetingId, inApp }),
  });
  const joinMeeting = (meetingId: string) => {
    forgetFailures(lesson, resource);
    meeting.mutate(meetingId);
  };
  const onOpen = cardOpener({
    meeting: joinMeeting,
    resource: (ref) => {
      forgetFailures(lesson, meeting);
      resource.mutate(ref);
    },
  });
  return {
    refs: { audience: 'portal', studentId: id } as const,
    media: { ...media, photosInApp: true },
    tz,
    meetingTz: phoneTz(),
    cards: { onOpen, onOpenResource: onOpen },
    joinMeeting,
    meetingError: meeting.error ? t.meetingLive.openFailed : null,
    join: (lessonId: string) => {
      forgetFailures(meeting, resource);
      lesson.join(lessonId);
    },
    busy: lesson.busy,
    error: resource.error ? t.portal.fileFailed : lesson.error,
    picture,
    close,
  };
}
