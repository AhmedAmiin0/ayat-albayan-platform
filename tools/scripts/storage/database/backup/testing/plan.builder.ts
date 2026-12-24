// Runs of the backup workflow as GitHub lists them:
// `aRun(7).at(ago(4)).dumped().kept('github').failed('minio')`.
import {
  type BackupFacts,
  type Job,
  RESTORE_JOB,
  type Self,
  STEPS,
  type Store,
} from '../plan/index.ts';

const HOUR = 3_600_000;
const NOW = Date.parse('2026-12-24T01:30:00Z');

/** The run that asks for the plan. */
export const SELF: Self = { run: 900, event: 'schedule', now: NOW, restoreTest: false };

export const ago = (hours: number): string => new Date(NOW - hours * HOUR).toISOString();

interface Shape {
  id: number;
  event: Self['event'];
  status: string;
  created: string;
  /** When its steps ended. */
  at: string;
  /** Name of a step → conclusion; null is a step that has not ended. */
  steps: Readonly<Record<string, string | null>>;
  /** How the job `dump` ended as a whole; null while it runs, or when GitHub does not say. */
  conclusion: string | null;
  /** The names of its jobs beside `dump`. */
  jobs: readonly string[];
  /** How the job `restore` and its comparison ended; none when nothing was tested. */
  test: { job: string | null; compare: string | null } | null;
  /** GitHub lists no job of a run that was cancelled while it waited for its turn. */
  started: boolean;
}

interface RunBuilder {
  at: (time: string) => RunBuilder;
  /** Only for a run that was started again: `at` is then its latest attempt. */
  created: (time: string) => RunBuilder;
  by: (event: Self['event']) => RunBuilder;
  dumped: (conclusion?: string | null) => RunBuilder;
  kept: (...stores: Store[]) => RunBuilder;
  failed: (store: Store, conclusion?: string | null) => RunBuilder;
  /** The job as a whole: `cancelled` when a person or the time limit cut it off. */
  ended: (conclusion: string | null) => RunBuilder;
  withJob: (name: string) => RunBuilder;
  /** Its copy was restored and compared. */
  tested: (compare?: string | null, job?: string | null) => RunBuilder;
  going: () => RunBuilder;
  neverStarted: () => RunBuilder;
  build: () => Shape;
}

const NEW: Omit<Shape, 'id'> = {
  event: 'schedule',
  status: 'completed',
  created: ago(1),
  at: ago(1),
  steps: {},
  conclusion: 'success',
  jobs: [],
  test: null,
  started: true,
};

function builder(run: Shape): RunBuilder {
  const and = (over: Partial<Shape>): RunBuilder => builder({ ...run, ...over });
  const step = (steps: Shape['steps']): RunBuilder => and({ steps: { ...run.steps, ...steps } });
  return {
    at: (at) => and({ at, created: at }),
    created: (created) => and({ created }),
    by: (event) => and({ event }),
    dumped: (conclusion = 'success') => step({ [STEPS.dump]: conclusion }),
    kept: (...stores) => step(Object.fromEntries(stores.map((store) => [STEPS[store], 'success']))),
    failed: (store, conclusion = 'failure') => step({ [STEPS[store]]: conclusion }),
    ended: (conclusion) => and({ conclusion }),
    withJob: (name) => and({ jobs: [...run.jobs, name] }),
    tested: (compare = 'success', job = compare) => and({ test: { job, compare } }),
    going: () => and({ status: 'in_progress', conclusion: null }),
    neverStarted: () => and({ status: 'completed', started: false }),
    build: () => run,
  };
}

/** A planned run in which nothing was dumped or copied. */
export const aRun = (id: number): RunBuilder => builder({ id, ...NEW });

function jobsOf({ id, at, steps, conclusion, jobs, test, started }: Shape): Job[] {
  const job = (name: string, ended: string | null, of: Job['steps']): Job => ({
    run_id: id,
    name,
    conclusion: ended,
    started_at: at,
    steps: of,
  });
  const stepsOf = (ends: Shape['steps']): Job['steps'] =>
    Object.entries(ends).map(([name, end]) => ({
      name,
      conclusion: end,
      completed_at: end === null ? null : at,
    }));
  const restore =
    test === null ? [] : [job(RESTORE_JOB, test.job, stepsOf({ [STEPS.compare]: test.compare }))];
  const others = jobs.map((name) => job(name, 'success', []));
  return started ? [job('dump', conclusion, stepsOf(steps)), ...restore, ...others] : [];
}

export function facts(...runs: RunBuilder[]): BackupFacts {
  const shapes = runs.map((run) => run.build());
  return {
    runs: shapes.map(({ id, event, status, created }) => ({
      id,
      event,
      status,
      created_at: created,
    })),
    jobs: shapes.flatMap(jobsOf),
  };
}
