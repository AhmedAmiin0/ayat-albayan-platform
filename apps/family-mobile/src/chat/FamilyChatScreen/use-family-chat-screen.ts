import { cardOpener, type ResourceRef } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { useDeviceChannelMedia } from '@ab/mobile-kit/channel/media';
import { studentOf, useFamilyClock, usePortalMe } from '@/portal';
import { openMeeting, useRoomsInApp } from '@/room';
import { usePicture } from '@/ui';
import { openResource } from './family-chat-screen.helpers';
import { useChatJoin } from './use-chat-join';

/**
 * The child's chat (docs/72 Part 7 items 3, 4, 6, 8): the kit's lesson bar on the student's clock,
 * an invite card's meeting and a resource card's file; a file that could not open says so.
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
  const joinMeeting = (meetingId: string) => meeting.mutate(meetingId);
  const onOpen = cardOpener({
    meeting: joinMeeting,
    resource: (ref) => resource.mutate(ref),
  });
  return {
    refs: { audience: 'portal', studentId: id } as const,
    media: { ...media, photosInApp: true },
    tz,
    cards: { onOpen, onOpenResource: onOpen },
    joinMeeting,
    meetingError: meeting.error ? t.meetingLive.openFailed : null,
    join: lesson.join,
    busy: lesson.busy,
    error: resource.error ? t.portal.fileFailed : lesson.error,
    picture,
    close,
  };
}
