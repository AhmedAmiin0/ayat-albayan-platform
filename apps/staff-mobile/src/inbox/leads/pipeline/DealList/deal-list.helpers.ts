import { apiErrorCode } from '@ab/client-core';
import { dealRefusalSchema, type DealBoard, type PipelineRef } from '@ab/shared';
import type { ClockCycle } from '@ab/time';
import { ApiError, type FilterPill, t } from '@ab/mobile-kit';
import { clockAt } from '@/inbox/shared/format';
import { dealStageChangedText } from '@/inbox/leads/pipeline/deal-words';
import { ownerValue } from '@/inbox/leads/pipeline/pipeline-words';
import type { DealBodyKind, DealReadState } from './DealList.types';

const P = t.crm.pipeline;

const stagesIn = (board: DealBoard | undefined) => board?.stages ?? [];

/** The picked stage when the pipeline has it; else the first with a deal; else its first. */
export function shownDealStage(picked: string | null, board: DealBoard | undefined) {
  const stages = stagesIn(board);
  const found = stages.find((s) => s.id === picked) ?? stages.find((s) => s.count > 0);
  return (found ?? stages[0])?.id ?? null;
}

/** The list is asked once the board named its pipeline and a stage is shown. */
export const listReady = (ask: { pipeline: string; stage: string }): boolean =>
  ask.pipeline !== '' && ask.stage !== '';

/** The list's ask: the pipeline the board answered with and the shown stage ('' while none). */
export function dealListAsk(board: DealBoard | undefined, stage: string | null) {
  return { pipeline: board?.pipeline.id ?? '', stage: stage ?? '' };
}

/** The stage pills with their counts. */
export const dealPills = (board: DealBoard | undefined): FilterPill<string>[] =>
  stagesIn(board).map((s) => ({ value: s.id, label: s.name, count: s.count }));

export const stagesOf = (board: DealBoard | undefined): PipelineRef[] =>
  stagesIn(board).map(({ id, name }) => ({ id, name }));

export const pipelineItems = (board: DealBoard | undefined): FilterPill<string>[] =>
  (board?.pipelines ?? []).map((p) => ({ value: p.id, label: p.name }));

const codeIs = (code: string) => (r: DealReadState) => apiErrorCode(r.boardError) === code;

/** The first that applies; else the list. */
const BODY_RULES: readonly (readonly [(r: DealReadState) => boolean, DealBodyKind])[] = [
  [(r) => !r.contacts, 'denied'],
  [codeIs('contacts_required'), 'denied'],
  [(r) => r.board !== undefined, 'list'],
  [codeIs('pipeline_missing'), 'missing'],
  [(r) => r.boardError !== null, 'failed'],
];

const bodyKind = (r: DealReadState): DealBodyKind =>
  BODY_RULES.find(([applies]) => applies(r))?.[1] ?? 'loading';

/** The note; over a saved list that could not be read again, the last-updated line. */
function subtitleOf(list: DealReadState['list'], clock: { tz: string; cycle: ClockCycle }) {
  if (!list.isError || !list.hasData) return P.customNote;
  return t.mobile.lastUpdated.replace('{time}', clockAt(list.at, clock.cycle, clock.tz));
}

/** What the view derives from its reads. */
export function dealViewState(r: DealReadState, clock: { tz: string; cycle: ClockCycle }) {
  const pipeline = r.board?.pipeline.name;
  return {
    clock: { ...clock, now: new Date(r.board?.server_now ?? r.boardAt) },
    subtitle: subtitleOf(r.list, clock),
    body: bodyKind(r),
    pipelineLabel: pipeline === undefined ? null : P.picker.button.replace('{name}', pipeline),
    ownerLabel: r.board ? ownerValue(r.owner, r.board.owners) : null,
    empty: emptyOf(r),
  };
}

function emptyOf(r: DealReadState): 'none' | 'mine' | 'stage' {
  if (r.list.isPending) return 'none';
  return r.owner === 'mine' && r.board?.owners_shown === true ? 'mine' : 'stage';
}

type Said = (error: unknown, stages: readonly PipelineRef[]) => string | null;

const nameOf = (stages: readonly PipelineRef[], id: string): string =>
  stages.find((s) => s.id === id)?.name ?? '';

/** The words per code of a refused move. */
const BY_CODE: Readonly<Record<string, Said>> = {
  stage_changed: (e, stages) => {
    const body = dealRefusalSchema.safeParse(e instanceof ApiError ? e.body : null);
    return body.success ? dealStageChangedText(nameOf(stages, body.data.stage)) : null;
  },
  contacts_required: () => P.errors.contacts_required,
  stage_missing: () => P.errors.stage_missing,
};

const gone = (e: unknown): boolean => e instanceof ApiError && e.status === 404;

/** What a failed deal move says (409, 404, 403, offline). */
export function dealMoveError(error: unknown, stages: readonly PipelineRef[]): string {
  const said = BY_CODE[apiErrorCode(error) ?? '']?.(error, stages) ?? null;
  if (said !== null) return said;
  return gone(error) ? P.deals.gone : P.errors.failed;
}

export const stageName = nameOf;

const SAVE_WORDS: Readonly<Partial<Record<string, string>>> = {
  source_changed: P.errors.source_changed,
  contacts_required: P.errors.contacts_required,
  stage_missing: P.errors.stage_missing,
};

/** What a refused new deal says: the contact went (404), a refusal by its code, else offline. */
export function dealSaveError(error: unknown): string {
  return gone(error)
    ? P.deals.contactGone
    : (SAVE_WORDS[apiErrorCode(error) ?? ''] ?? P.deals.failed);
}
