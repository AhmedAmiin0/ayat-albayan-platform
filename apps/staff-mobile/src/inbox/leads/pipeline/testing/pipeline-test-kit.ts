import { systemPermissionsOf, type LeadStatus, LEAD_STATUSES, type UserRole } from '@ab/catalog';
import type { PipelineBoard, PipelineCard, PipelineMove } from '@ab/shared';
import { aPipelineCard } from '@ab/shared/testing';
import type { QueryClient } from '@tanstack/react-query';
import { pathKey } from '@ab/mobile-kit';
import type { MockCall } from '@ab/testing/mock-call';
import { createTestQueryClient, seedPublicConfig } from '@/test/query';

const ME = 'a1000000-0000-4000-8000-0000000000aa';
const SERVER_NOW = '2026-12-30T07:00:00.000Z';
export const LEAD = (n: number) => `e1000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

interface Signed {
  on?: boolean;
  inbox?: boolean;
  role?: UserRole;
  keys?: readonly string[];
}

/** A client signed in as `role` (its system keys unless given), with the pipeline `on`. */
export function pipelineClient({ on = true, inbox = true, role = 'admin', keys }: Signed = {}) {
  const client: QueryClient = createTestQueryClient();
  seedPublicConfig(client, { crm_pipeline_enabled: on, crm_inbox_enabled: inbox });
  const permissions = keys ?? systemPermissionsOf(role);
  client.setQueryData(pathKey('/auth/me'), { id: ME, role, permissions });
  return client;
}

const move = (stage: LeadStatus, patch: Partial<PipelineMove> = {}): PipelineMove => ({
  stage,
  kind: 'free',
  reason: null,
  at: null,
  opens: null,
  ...patch,
});

/** A card in `stage` whose every other stage is free, with the given answers over them. */
export function cardIn(stage: LeadStatus, answers: PipelineMove[] = []): PipelineCard {
  const moves = LEAD_STATUSES.map(
    (s) => answers.find((a) => a.stage === s) ?? move(s, s === stage ? { kind: 'current' } : {}),
  );
  return aPipelineCard().withId(LEAD(1)).inStage(stage).withMoves(moves).build();
}

export const answer = move;

/** The board: the given cards, each stage counted. */
export function boardOf(cards: PipelineCard[], patch: Partial<PipelineBoard> = {}): PipelineBoard {
  const stages = LEAD_STATUSES.map((stage) => {
    const inStage = cards.filter((c) => c.stage === stage);
    return { stage, count: inStage.length, cards: inStage };
  });
  return {
    source: 'lead_status',
    owner: 'all',
    owners_shown: true,
    owners: [{ id: ME, name: 'أنا نفسي' }],
    can_move: true,
    stages,
    server_now: SERVER_NOW,
    ...patch,
  };
}

function pageFor(board: PipelineBoard, path: string) {
  const stage = new URLSearchParams(path.split('?')[1]).get('stage');
  const found = board.stages.find((s) => s.stage === stage);
  const items = found?.cards ?? [];
  return { stage, count: items.length, items, next_cursor: null, server_now: SERVER_NOW };
}

/** GET /crm/pipeline and /crm/pipeline/cards answer from one board; writes answer `moved`. */
export function answerPipeline(api: MockCall, board: PipelineBoard): void {
  api.answer('GET', '/crm/pipeline', board);
  api.onRead(async ({ path }) =>
    path.startsWith('/crm/pipeline/cards') ? pageFor(board, path) : [],
  );
}

/** Every request to the pipeline's routes. */
export const pipelineRequests = (api: MockCall) =>
  api.requests().filter((r) => r.path.startsWith('/crm/pipeline'));
