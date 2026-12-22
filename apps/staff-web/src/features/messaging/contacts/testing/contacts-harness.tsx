import type { Permission } from '@ab/catalog';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { meQuery, publicConfigQuery, type Me } from '@ab/web-kit';

// Tests only: a contacts screen with /auth/me and the public settings already answered, the
// contacts section on unless `on` is false; the inbox section off unless `inboxOn`.

const ME = 'e1000000-0000-4000-8000-000000000001';

/** Every key the contacts screens read: the admin's set. */
export const ALL_KEYS: Permission[] = [
  'contacts.read',
  'contacts.edit',
  'contacts.import',
  'contacts.merge',
  'tags.manage',
  'fields.manage',
  'inbox.assign',
  'inbox.claim',
  'inbox.lists',
  'inbox.read',
];

export interface ContactsRender {
  keys?: Permission[];
  on?: boolean;
  inboxOn?: boolean;
  role?: 'admin' | 'sales';
}

const settings = (on: boolean, inboxOn: boolean) => ({
  ...PUBLIC_SETTING_DEFAULTS,
  crm_contacts_enabled: on,
  crm_inbox_enabled: inboxOn,
  custom: {},
});

export function renderContacts(ui: ReactElement, options: ContactsRender = {}) {
  const { keys = ALL_KEYS, on = true, inboxOn = false, role = 'admin' } = options;
  const me: Me = { id: ME, email: null, role, permissions: keys };
  const seeds: (readonly [readonly unknown[], unknown])[] = [
    [meQuery.queryKey, me],
    [publicConfigQuery.queryKey, settings(on, inboxOn)],
  ];
  const client = new QueryClient();
  client.setDefaultOptions({ queries: { retry: false }, mutations: { retry: false } });
  for (const [key, data] of seeds) client.setQueryData(key, data);
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
  return client;
}
