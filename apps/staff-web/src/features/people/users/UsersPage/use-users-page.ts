import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t, usePermissions } from '@ab/web-kit';
import { useStaffPresence } from '@/features/platform/presence';
import { userListQuery, type UsersPageView } from '@/features/people/users/api';
import type { UsersPageProps } from './UsersPage.types';
import { usersTabs } from './users-tabs';

const FIRST: UsersPageView = { q: '', role: '', status: '', page: 1 };

/** Needs users.read; creating and panel actions need users.write. */
export function useUsersPage({ tab }: UsersPageProps) {
  const canWrite = usePermissions().can('users.write');
  const [view, setView] = useState<UsersPageView>(FIRST);
  const [opened, setOpened] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const list = useQuery(userListQuery(view));
  const presence = useStaffPresence();
  const total = list.data?.total;
  return {
    canWrite,
    presence,
    tabs: usersTabs(presence.enabled ? presence.online : undefined),
    panel: presence.shown ? tab : 'accounts',
    count: total === undefined ? null : t.users.count.replace('{n}', String(total)),
    accounts: { view, onView: setView, list, onOpen: setOpened },
    opened,
    close: () => setOpened(null),
    creating,
    startCreate: () => setCreating(true),
    stopCreate: () => setCreating(false),
    notice,
    dismiss: () => setNotice(null),
    done: (message: string) => {
      setOpened(null);
      setNotice(message);
    },
  };
}
