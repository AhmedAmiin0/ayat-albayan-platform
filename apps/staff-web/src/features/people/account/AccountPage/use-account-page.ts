import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { queryStateOf, type QueryStateKind } from '@ab/web-kit';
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

export function useAccountPage({ tab }: AccountPageProps) {
  const profile = useQuery(profileQuery);
  const [toast, setToast] = useState<string | null>(null);
  const panel = tab === 'appearance' ? tab : (WAITING[queryStateOf(profile)] ?? tab);
  return {
    profile,
    tabs: accountTabs(),
    panel,
    shownProfile: panel === 'profile' ? profile.data : undefined,
    retry: () => void profile.refetch(),
    toast,
    notify: setToast,
    dismiss: () => setToast(null),
  };
}
