import { currentServerNow, teacherJoinTargetQueryOptions } from '@ab/client-core';
import { call, inRoom, useScreenCover, type ScreenCover } from '@ab/mobile-kit';
import { useQuery } from '@tanstack/react-query';
import { usePathname } from 'expo-router';
import { useState } from 'react';
import { opensAtOf } from './opens-at';

const isAhead = (at: string | null): boolean =>
  at !== null && Date.parse(at) > currentServerNow().getTime();

/** Whether one of the app's rooms was opened above this screen, whose own path is none of them. */
function useRoomSeen(): boolean {
  const here = inRoom(usePathname());
  const [seen, setSeen] = useState(here);
  if (here && !seen) setSeen(true);
  return seen;
}

/**
 * What another screen of the app above it leaves of a link's screen (docs/72 Part 6): nothing, save
 * that a lesson's goes on waiting until its room opens, at the hour this screen last heard. Before
 * it the reader cannot have been in there, unless the room was opened early and they entered it
 * from above.
 */
export function useLinkCover(token: string): ScreenCover {
  const { data } = useQuery({ ...teacherJoinTargetQueryOptions(call, token), enabled: false });
  const seen = useRoomSeen();
  return useScreenCover(() => !seen && isAhead(opensAtOf(data)));
}
