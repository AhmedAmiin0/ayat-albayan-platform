import { useNavigate } from '@tanstack/react-router';
import { useEffect, useEffectEvent, useState } from 'react';

interface FollowOpenInput {
  current: string | undefined;
  openOn: string | undefined;
}

/** Runs `write` once the browser is on the page's own address: now, or after a held back press. */
function onOwnPage(home: string, write: () => void): () => void {
  const stop = () => window.removeEventListener('popstate', check);
  function check(): void {
    if (window.location.pathname !== home) return;
    stop();
    write();
  }
  window.addEventListener('popstate', check);
  check();
  return stop;
}

/**
 * The address names the open student, so a reload opens the same form. A back press that is held
 * for the question on leaving has already moved the browser to the page before: writing the address
 * then would put this page in the place of that one.
 */
export function useFollowOpen({ current, openOn }: FollowOpenInput): void {
  const navigate = useNavigate();
  const [home] = useState(() => window.location.pathname);
  const follow = useEffectEvent((student: string) => {
    if (student === openOn) return;
    void navigate({ to: '.', search: { student }, replace: true, resetScroll: false });
  });
  useEffect(
    () => (current ? onOwnPage(home, () => follow(current)) : undefined),
    [current, home],
  );
}
