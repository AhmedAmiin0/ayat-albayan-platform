import { systemPermissionsOf, type UserRole } from '@ab/catalog';
import type { DealBoard, DealCard, DealsOfChat } from '@ab/shared';
import { aDealBoard, aDealCard } from '@ab/shared/testing';
import type { QueryClient } from '@tanstack/react-query';
import { pathKey } from '@ab/mobile-kit';
import type { MockCall } from '@ab/testing/mock-call';
import { createTestQueryClient, seedPublicConfig } from '@/test/query';

const ME = 'a1000000-0000-4000-8000-0000000000aa';
export const SERVER_NOW = '2026-12-30T08:00:00.000Z';
export const PIPELINE = 'd1000000-0000-4000-8000-000000000001';
export const OTHER_PIPELINE = 'd1000000-0000-4000-8000-000000000002';
export const FIRST = 'd2000000-0000-4000-8000-000000000001';
export const SECOND = 'd2000000-0000-4000-8000-000000000002';
export const DEAL = (n: number) => `d3000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
export const CONTACT = (n: number) => `d4000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

interface Signed {
  on?: boolean;
  source?: 'lead_status' | 'custom';
  role?: UserRole;
  keys?: readonly string[];
}

/** Signed in as `role` (its system keys unless given), the pipeline on, custom pipelines in use. */
export function dealClient({ on = true, source = 'custom', role = 'admin', keys }: Signed = {}) {
  const client: QueryClient = createTestQueryClient();
  seedPublicConfig(client, {
    crm_pipeline_enabled: on,
    crm_inbox_enabled: true,
    crm_pipeline_source: source,
  });
  const permissions = keys ?? systemPermissionsOf(role);
  client.setQueryData(pathKey('/auth/me'), { id: ME, role, permissions });
  return client;
}

/** A deal in the first stage unless moved: `deal(2).inStage(SECOND).build()`. */
export const deal = (n: number) => aDealCard().withId(DEAL(n)).ownedBy(null);

/** The board of one pipeline with the given cards, and a second pipeline to pick. */
export const dealBoardOf = (cards: DealCard[], patch: Partial<DealBoard> = {}): DealBoard => ({
  ...aDealBoard().withCards(cards).build(),
  pipelines: [
    { id: PIPELINE, name: 'مسار الباقات' },
    { id: OTHER_PIPELINE, name: 'مسار المدارس' },
  ],
  ...patch,
});

function pageFor(board: DealBoard, path: string) {
  const stage = new URLSearchParams(path.split('?')[1]).get('stage');
  const items = board.stages.find((s) => s.id === stage)?.cards ?? [];
  return { stage, count: items.length, items, next_cursor: null, server_now: SERVER_NOW };
}

/** GET /crm/pipeline/custom and its /cards answer from one board. */
export function answerDeals(api: MockCall, board: DealBoard): void {
  api.answer('GET', '/crm/pipeline/custom', board);
  api.onRead(async ({ path }) =>
    path.startsWith('/crm/pipeline/custom/cards') ? pageFor(board, path) : [],
  );
}

/** The deal block's read of one chat. */
export const dealsOfChat = (titles: (string | null)[]): DealsOfChat => ({
  items: titles.map((title, i) => ({
    deal_id: DEAL(i + 1),
    pipeline: { id: PIPELINE, name: 'مسار الباقات' },
    stage: { id: SECOND, name: 'عرض السعر' },
    title,
    owner: i === 0 ? { id: ME, name: 'أنا نفسي' } : null,
  })),
  server_now: SERVER_NOW,
});

/** Every request to the deal routes. */
export const dealRequests = (api: MockCall) =>
  api.requests().filter((r) => r.path.startsWith('/crm/pipeline/'));

export const boardReads = (api: MockCall) =>
  api
    .reads()
    .filter((r) => r.path.startsWith('/crm/pipeline/custom') && !r.path.includes('/cards'));
