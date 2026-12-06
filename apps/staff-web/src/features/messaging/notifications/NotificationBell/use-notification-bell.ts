import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { notificationsQuery, t, useDismiss, usePermissions } from '@ab/web-kit';

const nameOf = (unread: number): string =>
  unread > 0 ? t.bell.openUnread.replace('{n}', String(unread)) : t.bell.open;

export function useNotificationBell() {
  const allowed = usePermissions().can('notifications.push');
  const list = useQuery({ ...notificationsQuery, enabled: allowed });
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };
  useDismiss(box, { open, onDismiss: close });
  const unread = list.data?.unread ?? 0;
  return {
    allowed,
    open,
    toggle: () => setOpen((v) => !v),
    close,
    box,
    button,
    unread,
    name: nameOf(unread),
  };
}
