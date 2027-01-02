import type { Permission } from '@ab/catalog';
import type { StaffTree } from '@ab/client-core';
import { PUBLIC_SETTING_DEFAULTS, type CrmPipelineSource } from '@ab/settings';
import type { CrmInboxPreviewRole } from '@ab/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { meQuery, publicConfigQuery, type Me } from '@ab/web-kit';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import { CrmInboxScope } from '@/features/messaging/inbox/threads/crm/CrmInboxScope';
import { CrmScopeContext } from '@/features/messaging/inbox/threads/crm/crm-inbox-context';
import type { CrmScope } from '@/features/messaging/inbox/threads/crm/crm-inbox.types';

// Tests only: the gated inbox rendered for one role, with /auth/me and the public settings
// already answered (nothing fetches them), the section on unless `on` is false.

export const ME = 'e1000000-0000-4000-8000-000000000001';

export const ADMIN_KEYS: Permission[] = [
  'inbox.read',
  'inbox.claim',
  'inbox.assign',
  'inbox.close',
  'inbox.notes',
  'inbox.read_all',
  'inbox.preview_as',
];

export interface CrmRender {
  role: StaffTree;
  keys?: Permission[];
  on?: boolean;
  /** crm_contacts_enabled; off by default, as shipped. */
  contactsOn?: boolean;
  /** crm_pipeline_enabled and crm_pipeline_source; off and lead statuses by default. */
  pipeline?: { on: boolean; source: CrmPipelineSource };
  /** A fixed scope (an opened chat, a preview) instead of the page's own. */
  scope?: FixedScope;
}

/** The chat the test opened from the gated list, and the preview picked. */
interface FixedScope {
  opened?: { thread: string; id: string; serverNow: string } | null;
  preview?: CrmInboxPreviewRole | undefined;
}

const OFF_SCOPE: CrmScope = {
  on: false,
  preview: undefined,
  setPreview: () => undefined,
  opened: {},
  open: () => undefined,
};

const fixed = ({ opened, preview }: FixedScope): CrmScope => ({
  ...OFF_SCOPE,
  on: true,
  preview,
  opened: opened ? { [opened.thread]: { id: opened.id, serverNow: opened.serverNow } } : {},
});

const scoped = (ui: ReactNode, scope: FixedScope | undefined) =>
  scope ? (
    <CrmScopeContext value={fixed(scope)}>{ui}</CrmScopeContext>
  ) : (
    <CrmInboxScope>{ui}</CrmInboxScope>
  );

export function renderCrm(ui: ReactElement, options: CrmRender) {
  const { role, keys = [], on = true, contactsOn = false, scope } = options;
  const pipeline = options.pipeline ?? { on: false, source: 'lead_status' };
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const me: Me = { id: ME, email: null, role, permissions: keys };
  client.setQueryData(meQuery.queryKey, me);
  client.setQueryData(publicConfigQuery.queryKey, {
    ...PUBLIC_SETTING_DEFAULTS,
    crm_inbox_enabled: on,
    crm_contacts_enabled: contactsOn,
    crm_pipeline_enabled: pipeline.on,
    crm_pipeline_source: pipeline.source,
    custom: {},
  });
  render(
    <QueryClientProvider client={client}>
      <InboxModeContext value={role}>{scoped(ui, scope)}</InboxModeContext>
    </QueryClientProvider>,
  );
  return client;
}
