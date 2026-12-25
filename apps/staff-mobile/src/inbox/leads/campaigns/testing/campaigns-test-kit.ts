import { systemPermissionsOf, type UserRole } from '@ab/catalog';
import type { BroadcastDetail } from '@ab/shared';
import { aBroadcast } from '@ab/shared/testing';
import type { QueryClient } from '@tanstack/react-query';
import { pathKey } from '@ab/mobile-kit';
import type { MockCall } from '@ab/testing/mock-call';
import { createTestQueryClient, seedPublicConfig } from '@/test/query';

export const ME = 'a1000000-0000-4000-8000-0000000000ab';

interface Signed {
  on?: boolean;
  role?: UserRole;
  /** Defaults to the role's system keys. */
  keys?: readonly string[];
}

/** A client signed in as `role`, with crm_broadcasts_enabled `on`. */
export function campaignsClient({ on = true, role = 'admin', keys }: Signed = {}): QueryClient {
  const client = createTestQueryClient();
  seedPublicConfig(client, { crm_broadcasts_enabled: on });
  const permissions = keys ?? systemPermissionsOf(role);
  client.setQueryData(pathKey('/auth/me'), { id: ME, role, permissions });
  return client;
}

/** The list and detail routes answering `campaign`; writes answer the next state. */
export function answerCampaigns(api: MockCall, campaign: BroadcastDetail = aBroadcast().build()) {
  const { server_now: serverNow } = campaign;
  const today = { rows: 0, cap: 250, room: 250 };
  api.answer('GET', '/crm/broadcasts', {
    items: [campaign],
    next_cursor: null,
    today,
    server_now: serverNow,
  });
  api.answer('GET', `/crm/broadcasts/${campaign.id}`, campaign);
  api.onWrite(async () => ({ ...campaign, state: 'paused' }));
}

export const campaignRequests = (api: MockCall) =>
  api.requests().filter((r) => r.path.startsWith('/crm/broadcasts'));
