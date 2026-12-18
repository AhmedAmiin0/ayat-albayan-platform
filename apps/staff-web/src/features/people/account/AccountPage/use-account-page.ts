import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { meQuery, type Me, queryStateOf, type QueryStateKind } from '@ab/web-kit';
import { profileQuery } from '@/features/people/account/api';
import type { AccountPageProps, AccountPanel } from './AccountPage.types';
import { accountTabs } from './account-tabs';

/** The profile and security tabs wait for the profile; appearance is a browser setting. */
const WAITING: Readonly<Record<QueryStateKind, AccountPanel | null>> = {
  loading: 'loading',
  error: 'error',
  empty: null,
  data: null,
};

function mayUseMcp(me: Me | null | undefined, id: string | undefined): boolean {
  return me?.role === 'admin' && me.id === id && me.permissions.includes('mcp.use');
}

export function useAccountPage({ tab }: AccountPageProps) {
  const profile = useQuery(profileQuery);
  const security = tab === 'security' && profile.data?.role.base === 'admin';
  const me = useQuery({ ...meQuery, enabled: security }).data;
  const mcp = security && mayUseMcp(me, profile.data?.id);
  const [toast, setToast] = useState<string | null>(null);
  const panel = tab === 'appearance' ? tab : (WAITING[queryStateOf(profile)] ?? tab);
  return {
    profile,
    tabs: accountTabs(),
    mcp,
    panel,
    shownProfile: panel === 'profile' ? profile.data : undefined,
    retry: () => void profile.refetch(),
    toast,
    notify: setToast,
    dismiss: () => setToast(null),
  };
}
