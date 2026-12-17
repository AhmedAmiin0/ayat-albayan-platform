import type { NotificationAudience } from '@ab/shared';
import type { AcademySettings } from '@ab/settings';
import type { QueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import type { Mock } from 'vitest';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { NUMBERS, PARITY_SAME } from '@/features/messaging/numbers/numbers.fixture';
import { LINES } from '@/features/messaging/templates/lines/template-lines-fixture';
import { CATALOGUE_ROUTE, SETTINGS } from '@/test/settings-fixture';
import { CommunicationsPage } from './CommunicationsPage';
import type { CommunicationsTab } from './page-search';

// Each test file mocks @/lib/api and the router's Link.

export interface Gate {
  open: boolean;
  reason: 'not_configured' | 'switch_off' | null;
  queued: number;
}

export interface RenderCommunications {
  read: Mock;
  tab?: CommunicationsTab;
  audience?: NotificationAudience;
  settings?: Partial<AcademySettings>;
  gate?: Gate;
  catalogue?: unknown;
  /** GET /settings/integrations (none by default). */
  integrations?: unknown;
  /** Stands in for the route's LeaveGuard (gets the unsaved names). */
  renderGuard?: (names: readonly string[]) => ReactNode;
  /** More answers, matched before the page's own. */
  routes?: readonly (readonly [string, unknown])[];
}

/** The page with its tab held in state (as the route holds it in `?tab=`). */
interface HarnessProps {
  initial: CommunicationsTab;
  audience?: NotificationAudience | undefined;
  renderGuard?: RenderCommunications['renderGuard'];
}

function Harness({ initial, audience, renderGuard }: HarnessProps) {
  const [tab, setTab] = useState<CommunicationsTab>(initial);
  return (
    <CommunicationsPage
      tab={tab}
      audience={audience}
      onTab={setTab}
      {...(renderGuard ? { renderGuard } : {})}
    />
  );
}

/** The first matching prefix wins. */
export function renderCommunications(input: RenderCommunications): QueryClient {
  const settings = { ...SETTINGS, ...input.settings };
  const gate = input.gate ?? {
    open: settings.messaging_enabled,
    reason: settings.messaging_enabled ? null : 'switch_off',
    queued: 0,
  };
  routeFetch(input.read, [
    ...(input.routes ?? []),
    ['/config/meta', { meta: {} }],
    ['/settings/integrations', input.integrations ?? []],
    ['/settings', settings],
    input.catalogue === undefined ? CATALOGUE_ROUTE : ['/admin/notifications', input.catalogue],
    ['/messages/gate', gate],
    ['/messaging/templates/lines', LINES],
    ['/messaging/templates', []],
    ['/admin/numbers/own-traffic', { inbound_7d: 3 }],
    ['/admin/numbers', NUMBERS],
    ['/admin/communications/parity', PARITY_SAME],
  ]);
  return renderWithClient(
    <Harness
      initial={input.tab ?? 'overview'}
      audience={input.audience}
      renderGuard={input.renderGuard}
    />,
  );
}
