import type { Permission } from '@ab/catalog';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { meQuery, publicConfigQuery, type Me } from '@ab/web-kit';

// Tests only: an automations screen with /auth/me and the public settings already answered.

const ME = 'e1000000-0000-4000-8000-000000000001';

export interface AutomationsRender {
  keys?: Permission[];
  on?: boolean;
}

export function renderAutomations(ui: ReactElement, options: AutomationsRender = {}) {
  const { keys = ['automation.manage', 'inbox.read', 'inbox.send'], on = true } = options;
  const me: Me = { id: ME, email: null, role: 'admin', permissions: keys };
  const settings = { ...PUBLIC_SETTING_DEFAULTS, crm_automations_enabled: on, custom: {} };
  const client = new QueryClient();
  client.setDefaultOptions({ queries: { retry: false }, mutations: { retry: false } });
  client.setQueryData(meQuery.queryKey, me);
  client.setQueryData(publicConfigQuery.queryKey, settings);
  render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
  return client;
}
