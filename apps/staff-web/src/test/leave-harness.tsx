import type { Permission } from '@ab/catalog';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { ApiError, meQuery, publicConfigQuery, type Me } from '@ab/web-kit';

// Tests only: a screen of the leave part with /auth/me and the public settings already answered,
// so what the screen asks for is only its own. The part is on unless `on` is false.

export interface LeaveRender {
  keys?: Permission[];
  on?: boolean;
  role?: 'admin' | 'teacher';
}

const OFFICE: Permission[] = [
  'availability.read',
  'availability.write',
  'lessons.read',
  'lessons.write',
  'students.read',
];

export function renderLeave(ui: ReactElement, options: LeaveRender = {}): QueryClient {
  const { keys = OFFICE, on = true, role = 'admin' } = options;
  const me: Me = {
    id: 'e1000000-0000-4000-8000-000000000001',
    email: null,
    role,
    permissions: keys,
  };
  const config = { ...PUBLIC_SETTING_DEFAULTS, hr_leave_lessons_enabled: on, custom: {} };
  const client = new QueryClient();
  client.setDefaultOptions({ queries: { retry: false }, mutations: { retry: false } });
  client.setQueryData(meQuery.queryKey, me);
  client.setQueryData(publicConfigQuery.queryKey, config);
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
  return client;
}

/** What a request fails with; nothing reports it before its request is sent. */
function failing(error: Error): Promise<never> {
  const failed = Promise.reject(error);
  failed.catch(() => undefined);
  return failed;
}

/** A refusal to answer with. */
export const refusal = (status: number, body: unknown = null) =>
  failing(new ApiError(status, body));

/** The request left, and its answer never came. */
export const noAnswer = () => failing(new TypeError('Failed to fetch'));
