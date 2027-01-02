import { useNavigate } from '@tanstack/react-router';
import { useEffect, useEffectEvent } from 'react';

interface FollowOpenInput {
  current: string | undefined;
  openOn: string | undefined;
}

/** The address names the open student, so a reload opens the same form. */
export function useFollowOpen({ current, openOn }: FollowOpenInput): void {
  const navigate = useNavigate();
  const follow = useEffectEvent((student: string) => {
    if (student === openOn) return;
    void navigate({ to: '.', search: { student }, replace: true, resetScroll: false });
  });
  useEffect(() => {
    if (current) follow(current);
  }, [current]);
}
