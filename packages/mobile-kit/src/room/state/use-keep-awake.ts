import { useEffect } from 'react';
import type { ScreenAwake } from '../model/room-ports.types';

interface KeepAwakeInput {
  screen: ScreenAwake;
  live: boolean;
}

/** The phone's screen timeout would end the lesson: the screen stays on while it is live. */
export function useKeepAwake({ screen, live }: KeepAwakeInput): void {
  useEffect(() => {
    if (!live) return;
    screen.keepOn();
    return () => screen.allowOff();
  }, [screen, live]);
}
