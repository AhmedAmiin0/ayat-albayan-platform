import { useEffect } from 'react';
import { t } from '@ab/web-kit';
import { tabTitle } from './tab-title';

/** Mirrors the shown page (and an unread count) into document.title, an outside system. */
export function useTabTitle(page: string, unread = 0): void {
  const title = tabTitle(page, unread);
  useEffect(() => {
    document.title = title;
  }, [title]);
  useEffect(
    () => () => {
      document.title = t.app.name;
    },
    [],
  );
}
