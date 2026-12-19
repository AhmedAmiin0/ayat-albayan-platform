import { useEffect } from 'react';
import { lessonCallPort } from '../lesson-call.registry';
import { askFullScreenOnce } from './full-screen-ask';

/** Mounted by each app's signed-in layout: the once-only full-screen permission ask. */
export function useFullScreenAsk(): void {
  useEffect(() => {
    void askFullScreenOnce(lessonCallPort()).catch(() => undefined);
  }, []);
}
