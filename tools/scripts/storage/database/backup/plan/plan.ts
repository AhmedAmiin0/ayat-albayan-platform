import { z } from 'zod';
import { canBeFetched, HOUR, newestDump, storesBehind, triesSince, weekAgo } from './history.ts';
import { type BackupFacts, type Job, privateStoreSchema, type Self } from './plan.schemas.ts';
import type { Decision, Dump, Plan } from './plan.types.ts';
import { isTestedThisWeek } from './week.ts';

// Every dump costs a part of the month's traffic: 20 hours let six starts a day make one dump.
const DUMP_FROM = 20 * HOUR;
const LATE_AFTER = 30 * HOUR;
// When every try fails, or no store keeps the file, six starts a day would use up the traffic that
// the live database needs. Three tries bridge an outage of eight hours.
const MOST_TRIES = 3;

const PLACES = z.record(privateStoreSchema, z.string()).readonly().decode({
  minio: 'MinIO',
  second: 'the second company',
});

const NO_COPY = 'no good copy in the runs that were read';

const none = (reason: string): Decision => ({ action: 'none', run: null, stores: [], reason });
const dump = (why: string): Decision => ({
  action: 'dump',
  run: null,
  stores: [],
  reason: `${why}: a new dump is made`,
});

function dumpUnlessTired(why: string, jobs: readonly Job[], self: Self): Decision {
  const tries = triesSince(jobs, self.now - DUMP_FROM);
  const waits = 'the next one waits, each costs traffic';
  return tries < MOST_TRIES
    ? dump(why)
    : none(`${why}, but ${tries} tries in the last 20 h gave none: ${waits}`);
}

/** The file of the last copy for the stores that missed it; null when there is nothing to send. */
function refill(newest: Dump, jobs: readonly Job[], copy: string): Decision | null {
  const stores = canBeFetched(newest) ? storesBehind(newest, jobs) : [];
  const places = stores.map((store) => PLACES[store]).join(' and ');
  const reason = `${copy}, is missing at ${places}: the same file goes there`;
  return stores.length === 0 ? null : { action: 'refill', run: newest.job.run_id, stores, reason };
}

const nothingMissing = (newest: Dump, copy: string): Decision =>
  none(
    canBeFetched(newest)
      ? `${copy}, is not missing anywhere: nothing to do`
      : `${copy}, was not kept at GitHub to be given again: the next dump fills the gaps`,
  );

function decide(newest: Dump | undefined, jobs: readonly Job[], self: Self): Decision {
  if (self.event === 'workflow_dispatch') return dump('a person started this run');
  if (newest === undefined) return dumpUnlessTired(NO_COPY, jobs, self);
  const age = self.now - newest.at;
  const copy = `the newest good copy, ${Math.floor(age / HOUR)} h old`;
  const next =
    age >= DUMP_FROM
      ? dumpUnlessTired(`${copy}, is no longer fresh`, jobs, self)
      : nothingMissing(newest, copy);
  // While the next dump waits, the last copy may lie at GitHub alone: sending it costs no dump.
  return next.action === 'dump' ? next : (refill(newest, jobs, copy) ?? next);
}

/** Only what the listed runs did: facts.sh lets no stranger's run into the list. The run that asks
 * has done nothing yet, except in an attempt before this one, and that copy counts like any. */
function pastJobs({ runs, jobs }: BackupFacts): Job[] {
  const listed = new Set(runs.map(({ id }) => id));
  return jobs.filter((job) => listed.has(job.run_id));
}

/** What this start of the workflow does: a new dump, the last file once more, or nothing. */
export function verdict(facts: BackupFacts, self: Self): Plan {
  const jobs = pastJobs(facts);
  const newest = newestDump(jobs);
  const decision = decide(newest, jobs, self);
  const isDue = self.restoreTest || !isTestedThisWeek(jobs, self.now);
  return {
    ...decision,
    // Only a new dump can be locked for the test too. After a red one the next dump is tried.
    test: decision.action === 'dump' && isDue,
    late: newest === undefined || self.now - newest.at > LATE_AFTER,
    week: weekAgo(jobs, self.now),
  };
}
