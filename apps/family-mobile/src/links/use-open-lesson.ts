import { router } from 'expo-router';
import { useEffect } from 'react';

function openAboveHome(href: string): void {
  router.replace('/');
  router.push(href);
}

/**
 * Opened warm, the link route sits above the screen the reader came from, so the lesson takes
 * its place; opened cold, nothing is beneath it, so home goes under the lesson for back to reach.
 */
function openLesson(href: string): void {
  const open = router.canGoBack() ? () => router.replace(href) : () => openAboveHome(href);
  open();
}

/** A lesson link leaves for the lesson screen once its child is known (`href` set). */
export function useOpenLesson(href: string | null): void {
  useEffect(() => {
    if (href !== null) openLesson(href);
  }, [href]);
}
