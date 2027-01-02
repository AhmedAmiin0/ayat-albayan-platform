import { forgetFailures, type ChannelCardActions, type ResourceRef } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useClock } from '@ab/web-kit';
import {
  chatError,
  inNewTab,
  lessonUrl,
  meetingAttempt,
  meetingError,
  resourceUrl,
} from './family-chat.helpers';
import { useMeetingJoin } from './use-meeting-join';
import type { MeetingJoin, Props } from './FamilyChat.types';

/**
 * The family's chat (docs/72 Part 7 items 3, 4, 6, 8): the lesson bar opens the lesson's join
 * target in a tab, an invite card or the meeting bar its meeting over the page, a resource card its
 * link. The tab opens inside the tap and the link is read into it after. A new press takes the
 * older failures off the screen.
 */
export function useFamilyChat({ student }: Props) {
  const client = useQueryClient();
  const clock = useClock();
  const lesson = useMutation({ mutationFn: (lessonId: string) => lessonUrl(client, lessonId) });
  const { meeting, joinMeeting, refusedAtMs, room, presses, leave } = useMeetingJoin(student.id);
  const resource = useMutation({
    mutationFn: (ref: ResourceRef) => resourceUrl(client, { ...ref, studentId: student.id }),
  });
  const failed = { lesson: lesson.error, resource: resource.error };
  const zoned = { ...clock, tz: student.tz };
  const enter = (join: MeetingJoin) => {
    forgetFailures(lesson, resource);
    joinMeeting(join);
  };
  const cards: ChannelCardActions = {
    onOpen: (card) => enter({ meetingId: card.meeting_id, startsAt: card.starts_at }),
    onOpenResource: ({ lesson_id: lessonId, resource_id: resourceId }) => {
      forgetFailures(lesson, meeting);
      inNewTab(() => resource.mutateAsync({ lessonId, resourceId }));
    },
  };
  return {
    refs: { audience: 'portal', studentId: student.id } as const,
    room,
    presses,
    leave,
    joinMeeting: (meetingId: string) => enter({ meetingId, startsAt: null }),
    meetingError: meetingError(meeting.error, zoned),
    attempt: meetingAttempt({ join: meeting.variables, error: meeting.error, refusedAtMs }, zoned),
    join: (lessonId: string) => {
      forgetFailures(meeting, resource);
      inNewTab(() => lesson.mutateAsync(lessonId));
    },
    busy: lesson.isPending,
    joiningMeeting: meeting.isPending,
    error: chatError(failed, clock),
    cards,
  };
}
