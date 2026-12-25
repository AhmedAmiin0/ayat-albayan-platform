import type { Permission } from '@ab/catalog';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import type { MockCall } from '@ab/testing/mock-call';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { meQuery, publicConfigQuery, type Me } from '@ab/web-kit';

// Tests only: a page of the staff module with /auth/me and the public settings already answered,
// the module and its staff file on unless `on` is false.

const ME = 'e1000000-0000-4000-8000-000000000001';

/** Every key a page of wave 1 reads: the admin's set. */
export const HR_KEYS: Permission[] = [
  'settings.read',
  'settings.write',
  'staff.read',
  'staff.write',
  'staff.papers',
  'staff.leave',
];

export interface HrRender {
  keys?: Permission[];
  on?: boolean;
}

export function renderHr(ui: ReactElement, { keys = HR_KEYS, on = true }: HrRender = {}) {
  const me: Me = { id: ME, email: null, role: 'admin', permissions: keys };
  const client = new QueryClient();
  client.setDefaultOptions({ queries: { retry: false }, mutations: { retry: false } });
  client.setQueryData(meQuery.queryKey, me);
  client.setQueryData(publicConfigQuery.queryKey, {
    ...PUBLIC_SETTING_DEFAULTS,
    hr_enabled: on,
    hr_staff_file_enabled: on,
    custom: {},
  });
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
  return client;
}

/** What was asked of the module's own routes. */
export const hrRequests = (api: MockCall) =>
  api.requests().filter((request) => request.path.startsWith('/hr/'));
