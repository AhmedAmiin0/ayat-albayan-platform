import { useEffect, useEffectEvent } from 'react';

interface FollowOpen {
  current: string | undefined;
  openOn: string | undefined;
  onOpen: ((studentId: string) => void) | undefined;
}

/** The address names the open student, so a reload opens the same form. */
export function useFollowOpen({ current, openOn, onOpen }: FollowOpen): void {
  const follow = useEffectEvent((studentId: string) => {
    if (studentId !== openOn) onOpen?.(studentId);
  });
  useEffect(() => {
    if (current) follow(current);
  }, [current]);
}
