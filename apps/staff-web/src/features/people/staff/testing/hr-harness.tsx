import type { Permission } from '@ab/catalog';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import type { MockCall } from '@ab/testing/mock-call';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { vi } from 'vitest';
import { meQuery, publicConfigQuery, supabase, type Me } from '@ab/web-kit';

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
  /** False: the public settings are asked for, as after a reload. */
  known?: boolean;
}

/** Realtime never answers here, so no test opens a socket; one about it brings its own client. */
function keepOffline(): void {
  if (vi.isMockFunction(supabase.realtime.setAuth)) return;
  vi.spyOn(supabase.realtime, 'setAuth').mockReturnValue(new Promise(() => undefined));
}

/** The public settings with the module and its staff file on, or both off. */
export const hrSwitches = (on: boolean) => ({
  ...PUBLIC_SETTING_DEFAULTS,
  hr_enabled: on,
  hr_staff_file_enabled: on,
  custom: {},
});

export function renderHr(ui: ReactElement, scene: HrRender = {}) {
  const { keys = HR_KEYS, on = true, known = true } = scene;
  keepOffline();
  const me: Me = { id: ME, email: null, role: 'admin', permissions: keys };
  const client = new QueryClient();
  client.setDefaultOptions({ queries: { retry: false }, mutations: { retry: false } });
  client.setQueryData(meQuery.queryKey, me);
  if (known) client.setQueryData(publicConfigQuery.queryKey, hrSwitches(on));
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
  return client;
}

/** What was asked of the module's own routes. */
export const hrRequests = (api: MockCall) =>
  api.requests().filter((request) => request.path.startsWith('/hr/'));
