import { t } from '@ab/web-kit';

/** The browser tab: the page, then the academy; unread chats first, seen from a background tab. */
export function tabTitle(page: string, unread = 0): string {
  const base = page && page !== t.app.name ? `${page} · ${t.app.name}` : t.app.name;
  return unread > 0 ? `(${unread}) ${base}` : base;
}
