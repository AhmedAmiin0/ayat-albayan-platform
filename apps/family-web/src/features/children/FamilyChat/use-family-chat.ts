import { cardOpener, type ResourceRef } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { portalApi, useClock } from '@ab/web-kit';
import { warmRoomEngine } from '@ab/web-kit/room';
import { chatError, inNewTab, lessonUrl, resourceUrl } from './family-chat.helpers';
import type { JoinedMeeting, Props } from './FamilyChat.types';

/**
 * The family's chat (docs/72 Part 7 items 3, 4, 6, 8): the lesson bar opens the lesson's join
 * target in a tab, an invite card opens its meeting over the page, a resource card its link. The
 * tab opens inside the tap and the link is read into it after.
 */
export function useFamilyChat({ student }: Props) {
  const client = useQueryClient();
  const clock = useClock();
  const [room, setRoom] = useState<JoinedMeeting | null>(null);
  const lesson = useMutation({ mutationFn: (lessonId: string) => lessonUrl(client, lessonId) });
  const enter = (meetingId: string) => portalApi.meetingJoin({ studentId: student.id, meetingId });
  const meeting = useMutation({
    mutationFn: enter,
    onMutate: () => warmRoomEngine(),
    onSuccess: (join, meetingId) => setRoom({ join, joinAgain: () => enter(meetingId) }),
  });
  const resource = useMutation({
    mutationFn: (ref: ResourceRef) => resourceUrl(client, { ...ref, studentId: student.id }),
  });
  const failed = { lesson: lesson.error, meeting: meeting.error, resource: resource.error };
  const open = cardOpener({
    meeting: (meetingId) => meeting.mutate(meetingId),
    resource: (ref) => inNewTab(() => resource.mutateAsync(ref)),
  });
  return {
    refs: { audience: 'portal', studentId: student.id } as const,
    room,
    leave: () => setRoom(null),
    join: (lessonId: string) => inNewTab(() => lesson.mutateAsync(lessonId)),
    busy: lesson.isPending || meeting.isPending,
    error: chatError(failed, clock),
    cards: { onOpen: open, onOpenResource: open },
  };
}
