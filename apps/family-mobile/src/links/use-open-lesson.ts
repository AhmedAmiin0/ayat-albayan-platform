import { useEffect } from 'react';
import { openLinked } from './open-linked';

/** A lesson link leaves for the lesson screen once its child is known (`href` set). */
export function useOpenLesson(href: string | null): void {
  useEffect(() => {
    if (href !== null) openLinked(href);
  }, [href]);
}
