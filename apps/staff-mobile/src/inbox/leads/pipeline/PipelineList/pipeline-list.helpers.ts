import { LEAD_STATUSES, type LeadStatus } from '@ab/catalog';
import { leadStatusStyle } from '@ab/money';
import {
  pipelineMoveRefusalSchema,
  type PipelineBoard,
  type PipelineCard,
  type PipelineMove,
  type PipelineMoveError,
  type PipelineMoveRefusal,
  type PipelineOwner,
} from '@ab/shared';
import { ApiError, type FilterPill, t } from '@ab/mobile-kit';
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

type Body = PipelineMoveRefusal;
type Said = (body: Body, to: LeadStatus, clock: PipelineClock) => string | null;

/** The server's own answer for `to`, as a 409 carries it: the card read before may be stale. */
const answerOf = (body: Body, to: LeadStatus, kind: PipelineMove['kind']): PipelineMove => ({
  stage: to,
  kind,
  reason: body.reason ?? null,
  at: body.at ?? null,
  opens: null,
});

const GONE = 404;

/** The words per code; a body that is not a refusal is the failure (offline included). */
const BY_CODE: Readonly<Record<PipelineMoveError, Said>> = {
  stage_changed: (b) =>
    b.stage ? P.errors.stage_changed.replace('{stage}', stageName(b.stage)) : null,
  not_your_lead: (b) => (b.lock ? P.locked[b.lock] : P.errors.not_your_lead),
  move_refused: (b, to, clock) => (b.reason ? reasonText(answerOf(b, to, 'refused'), clock) : null),
  /** Said only when another card's sheet is open, so the confirmation cannot be asked. */
  needs_confirm: (b, to, clock) =>
    b.reason ? reasonText(answerOf(b, to, 'confirm'), clock) : null,
};

const bodyOf = (error: unknown): Body | undefined =>
  error instanceof ApiError ? pipelineMoveRefusalSchema.safeParse(error.body).data : undefined;

const isGone = (error: unknown) => error instanceof ApiError && error.status === GONE;

/** What a failed move to `to` says (409 stage_changed, 404, a refusal, offline). */
export function moveErrorText(error: unknown, to: LeadStatus, clock: PipelineClock): string {
  if (isGone(error)) return P.errors.gone;
  const body = bodyOf(error);
  const said = body === undefined ? null : BY_CODE[body.code](body, to, clock);
  return said ?? P.errors.failed;
}

/** 409 needs_confirm: the confirmation the person did not see, from the server's reason. */
export function skippedConfirm(error: unknown, to: LeadStatus): PipelineMove | null {
  const body = bodyOf(error);
  return body?.code === 'needs_confirm' && body.reason ? answerOf(body, to, 'confirm') : null;
}

/** What an empty list shows: nothing while it reads, show all under my leads, else the line. */
function emptyKind(input: { pending: boolean; mine: boolean }): 'none' | 'mine' | 'stage' {
  if (input.pending) return 'none';
  return input.mine ? 'mine' : 'stage';
}

interface ReadState {
  board: PipelineBoard | undefined;
  boardAt: number;
  /** The list page's own server_now, for the time words while the board is on its way. */
  listNow?: string;
  owner: PipelineOwner;
  list: { isError: boolean; isPending: boolean; hasData: boolean; at: number };
}

/** the owner button; null while nobody can assign. */
const ownerLabelOf = (board: PipelineBoard | undefined, owner: PipelineOwner): string | null =>
  board?.owners_shown ? P.owner.button.replace('{value}', ownerValue(owner, board.owners)) : null;

/** What the view derives from its reads: the server's now, the header line, the empty kind. */
export function viewState(r: ReadState, clock: { tz: string; cycle: PipelineClock['cycle'] }) {
  return {
    clock: { ...clock, now: new Date(r.board?.server_now ?? r.listNow ?? r.boardAt) },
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
