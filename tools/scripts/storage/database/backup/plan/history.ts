import {
  type Job,
  type PrivateStore,
  privateStoreSchema,
  SIZE_JOB,
  type Step,
  type StepKey,
  STEPS,
  type Store,
  storeSchema,
} from './plan.schemas.ts';
import type { Dump, PastSize } from './plan.types.ts';

export const HOUR = 3_600_000;

const stepOf = (job: Job, key: StepKey): Step | undefined =>
  job.steps.find(({ name }) => name === STEPS[key]);

/** When the step ended well; null when it did not, or the job never had it. */
export function doneAt(job: Job, key: StepKey): number | null {
  const step = stepOf(job, key);
  const ended = step?.conclusion === 'success' ? step.completed_at : null;
  return ended === null ? null : Date.parse(ended);
}

const has = (job: Job, store: Store): boolean => doneAt(job, store) !== null;

/** A dump that no store took is lost with its machine. */
function goodDump(job: Job): Dump[] {
  const at = doneAt(job, 'dump');
  return at !== null && storeSchema.options.some((store) => has(job, store)) ? [{ at, job }] : [];
}

/** By the time of its steps: a run that is started again keeps its old number and date. */
export const newestDump = (jobs: readonly Job[]): Dump | undefined =>
  jobs.flatMap(goodDump).sort((a, b) => b.at - a.at)[0];

/** When the dump step ran, however it ended; not a number when it was skipped or never there. */
function triedAt(job: Job): number {
  const step = stepOf(job, 'dump');
  const tried = step !== undefined && step.conclusion !== 'skipped';
  return tried ? Date.parse(step.completed_at ?? job.started_at ?? '') : Number.NaN;
}

/** Dumps made or begun since then, kept or not: each one costs traffic. */
export const triesSince = (jobs: readonly Job[], since: number): number =>
  jobs.filter((job) => triedAt(job) > since).length;

/** Only GitHub gives a file back: the keys of the other stores may add, never read. */
export const canBeFetched = ({ job }: Dump): boolean => has(job, 'github');

// `skipped` is not here: in a job that ended by itself that is a store which is not set up.
const MISSED = new Set(['failure', 'cancelled', 'timed_out']);
const CUT_OFF = new Set(['cancelled', 'timed_out']);
const NO_TURN = new Set(['skipped', null]);

function hadTurn(job: Job, store: Store): boolean {
  const step = stepOf(job, store);
  return step !== undefined && !NO_TURN.has(step.conclusion);
}

/** In a job that was cut off, the steps after the cut read `skipped` or have no end at all. */
const lostTurn = (job: Job, store: Store): boolean =>
  CUT_OFF.has(job.conclusion ?? '') && stepOf(job, store) !== undefined && !hadTurn(job, store);

/** The private stores that missed the dump's file and did not get it from a later run. */
export function storesBehind(dump: Dump, jobs: readonly Job[]): PrivateStore[] {
  // A lost turn looks the same at a store that is not set up: only its other runs tell them apart.
  const isSetUp = (store: Store): boolean => jobs.some((job) => hadTurn(job, store));
  const missed = (store: Store): boolean =>
    MISSED.has(stepOf(dump.job, store)?.conclusion ?? '') ||
    (lostTurn(dump.job, store) && isSetUp(store));
  const refills = jobs.filter((job) => doneAt(job, 'dump') === null);
  const brought = (store: Store): boolean =>
    refills.some((job) => (doneAt(job, store) ?? -Infinity) > dump.at);
  return privateStoreSchema.options.filter((store) => missed(store) && !brought(store));
}

const WEEK = { from: 6 * 24, best: 7 * 24, to: 9 * 24 };

function sizeOf(job: Job, now: number): PastSize[] {
  const mb = SIZE_JOB.exec(job.name)?.[1];
  return mb === undefined || job.started_at === null
    ? []
    : [{ mb: Number(mb), hours: (now - Date.parse(job.started_at)) / HOUR }];
}

const offWeek = ({ hours }: PastSize): number => Math.abs(hours - WEEK.best);

/** The database's size closest to seven days ago. */
export function weekAgo(jobs: readonly Job[], now: number): PastSize | null {
  const [near] = jobs
    .flatMap((job) => sizeOf(job, now))
    .filter(({ hours }) => hours >= WEEK.from && hours <= WEEK.to)
    .sort((a, b) => offWeek(a) - offWeek(b));
  return near === undefined ? null : { mb: near.mb, hours: Math.round(near.hours) };
}
