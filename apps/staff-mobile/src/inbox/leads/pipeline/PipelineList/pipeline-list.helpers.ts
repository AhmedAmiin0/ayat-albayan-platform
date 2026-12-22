import { LEAD_STATUSES, leadStatusSchema, type LeadStatus } from '@ab/catalog';
import { leadStatusStyle } from '@ab/money';
import type { PipelineBoard, PipelineCard, PipelineOwner } from '@ab/shared';
import { ApiError, type FilterPill, t } from '@ab/mobile-kit';
import { z } from 'zod';
import { clockAt } from '@/inbox/shared/format';
import { ownerValue, reasonText, stageName } from '@/inbox/leads/pipeline/pipeline-words';
import type { PipelineClock } from '@/inbox/leads/pipeline/pipeline.types';

const P = t.crm.pipeline;

/** The picked stage; else the first stage, in LEAD_STATUSES order, that has a card; else new. */
export function shownStage(
  picked: LeadStatus | null,
  board: PipelineBoard | undefined,
): LeadStatus {
  if (picked !== null) return picked;
  return board?.stages.find((s) => s.count > 0)?.stage ?? 'new';
}

/** The stage chips with their counts and their marks (a shape as well as a colour). */
export const stagePills = (board: PipelineBoard | undefined): FilterPill<LeadStatus>[] =>
  LEAD_STATUSES.map((stage) => ({
    value: stage,
    label: stageName(stage),
    count: board?.stages.find((s) => s.stage === stage)?.count,
    ...leadStatusStyle[stage],
  }));

/** The card focus lands on once `moved` left the list: the next one, else the one before. */
export function nextCard(items: readonly PipelineCard[], moved: string): string | null {
  const at = items.findIndex((c) => c.lead_id === moved);
  if (at < 0) return null;
  return items[at + 1]?.lead_id ?? items[at - 1]?.lead_id ?? null;
}

const refusedBody = z.object({
  code: z.string(),
  stage: leadStatusSchema.optional(),
  reason: z.string().optional(),
  at: z.string().nullable().optional(),
});

type Body = z.infer<typeof refusedBody>;
type Said = (body: Body, card: PipelineCard, clock: PipelineClock) => string | null;

/** The words per code; a code with no words, or none, is the failure (offline included). */
const BY_CODE: Readonly<Record<string, Said>> = {
  lead_not_found: () => P.errors.gone,
  stage_changed: (b) =>
    b.stage ? P.errors.stage_changed.replace('{stage}', stageName(b.stage)) : null,
  not_your_lead: () => P.errors.not_your_lead,
  move_refused: (b, card, clock) => {
    const refused = card.moves.find((m) => m.reason !== null && m.reason === b.reason);
    return refused ? reasonText(refused, clock) : null;
  },
};

const bodyOf = (error: unknown): Body | undefined =>
  error instanceof ApiError ? refusedBody.safeParse(error.body).data : undefined;

/** What a failed move says (409 stage_changed, 404, a refusal, offline). */
export function moveErrorText(error: unknown, card: PipelineCard, clock: PipelineClock): string {
  const body = bodyOf(error);
  const said = body === undefined ? null : (BY_CODE[body.code]?.(body, card, clock) ?? null);
  return said ?? P.errors.failed;
}

/** 409 needs_confirm: the person did not see the confirmation, so show it. */
export const needsConfirm = (error: unknown): boolean => bodyOf(error)?.code === 'needs_confirm';

/** What an empty list shows: nothing while it reads, show all under my leads, else the line. */
function emptyKind(input: { pending: boolean; mine: boolean }): 'none' | 'mine' | 'stage' {
  if (input.pending) return 'none';
  return input.mine ? 'mine' : 'stage';
}

interface ReadState {
  board: PipelineBoard | undefined;
  boardAt: number;
  owner: PipelineOwner;
  list: { isError: boolean; isPending: boolean; hasData: boolean; at: number };
}

/** the owner button; null while nobody can assign. */
const ownerLabelOf = (board: PipelineBoard | undefined, owner: PipelineOwner): string | null =>
  board?.owners_shown ? P.owner.button.replace('{value}', ownerValue(owner, board.owners)) : null;

/** What the view derives from its reads: the server's now, the header line, the empty kind. */
export function viewState(r: ReadState, clock: { tz: string; cycle: PipelineClock['cycle'] }) {
  return {
    clock: { ...clock, now: new Date(r.board?.server_now ?? r.boardAt) },
    subtitle: subtitleOf(r.list, clock),
    ownerLabel: ownerLabelOf(r.board, r.owner),
    people: r.board?.owners ?? [],
    empty: emptyKind({ pending: r.list.isPending, mine: mineAlone(r) }),
  };
}

/** my leads applies: an empty list then offers show all. */
const mineAlone = (r: ReadState): boolean => r.owner === 'mine' && r.board?.owners_shown === true;

/** The note; over a saved list that could not be read again, the last-updated line. */
function subtitleOf(list: ReadState['list'], clock: { tz: string; cycle: PipelineClock['cycle'] }) {
  if (!list.isError || !list.hasData) return P.note;
  return t.mobile.lastUpdated.replace('{time}', clockAt(list.at, clock.cycle, clock.tz));
}
