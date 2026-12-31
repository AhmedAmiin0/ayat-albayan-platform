import { runningMeetingQueryOptions } from '@ab/client-core';
import type { RoomJoinResult } from '@ab/schedule';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { call, portalApi } from '@ab/web-kit';
import { warmRoomEngine } from '@ab/web-kit/room';

/**
 * A meeting joined from its card or its bar, over the page. A refused join and a room left read the
 * running meeting again: it may have ended meanwhile.
 */
export function useMeetingJoin(studentId: string) {
  const client = useQueryClient();
  const [room, setRoom] = useState<RoomJoinResult | null>(null);
  const { queryKey } = runningMeetingQueryOptions(call, studentId);
  const readAgain = () => void client.invalidateQueries({ queryKey });
  const meeting = useMutation({
    mutationFn: (meetingId: string) => portalApi.meetingJoin({ studentId, meetingId }),
    onMutate: () => warmRoomEngine(),
    onSuccess: (joined) => setRoom(joined),
    onError: readAgain,
  });
  const leave = () => {
    setRoom(null);
    readAgain();
  };
  return { meeting, room, leave };
}
