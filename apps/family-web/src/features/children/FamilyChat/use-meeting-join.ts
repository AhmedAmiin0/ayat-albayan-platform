import { deviceNowMs, runningMeetingQueryOptions } from '@ab/client-core';
import type { RoomJoinResult } from '@ab/schedule';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { call, portalApi } from '@ab/web-kit';
import { useKeptPresses, warmRoomEngine } from '@ab/web-kit/room';
import type { MeetingJoin } from './FamilyChat.types';

/**
 * A meeting joined from its card or its bar, over the page. A refused join and a room left read the
 * running meeting again: it may have ended meanwhile.
 */
export function useMeetingJoin(studentId: string) {
  const client = useQueryClient();
  const [room, setRoom] = useState<RoomJoinResult | null>(null);
  const presses = useKeptPresses();
  const [refusedAtMs, setRefusedAtMs] = useState(0);
  const { queryKey } = runningMeetingQueryOptions(call, studentId);
  const readAgain = () => void client.invalidateQueries({ queryKey });
  const meeting = useMutation({
    mutationFn: ({ meetingId }: MeetingJoin) => portalApi.meetingJoin({ studentId, meetingId }),
    onMutate: () => warmRoomEngine(),
    onError: () => {
      setRefusedAtMs(deviceNowMs());
      readAgain();
    },
  });
  // Given to the call, not the mutation: only the last meeting pressed opens its room.
  const joinMeeting = (join: MeetingJoin) => meeting.mutate(join, { onSuccess: setRoom });
  const leave = () => {
    setRoom(null);
    readAgain();
  };
  return { meeting, joinMeeting, refusedAtMs, room, presses, leave };
}
