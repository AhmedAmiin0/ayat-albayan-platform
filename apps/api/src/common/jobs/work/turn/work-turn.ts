import { errorMessage } from '@ab/core';
import { Logger } from '@nestjs/common';
import { workEnd } from '@/common/jobs/work/work.schemas';
import type { WorkFinish, WorkJob, WorkTaker } from '@/common/jobs/work/work.types';
import type { GivingUp, TryOutcome, TurnInput, Verdict, VerdictFacts } from './turn.types';
import { giveUpFailed, startsTooLate, verdictOf } from './verdict';
import { WorkStopped } from './work-stopped';

const log = new Logger('WorkJob');

const nameOf = (taker: WorkTaker, job: WorkJob): string =>
  `${taker.spec.kind} item ${String(job.item)} try ${String(job.attempt)}`;

/** Rejects when `signal` is cut, so a taker that does not listen cannot hold the lane. */
const cutOff = (signal: AbortSignal): Promise<never> =>
  new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('cut off')), { once: true });
  });

function outcomeOfError(signal: AbortSignal): TryOutcome {
  if (signal.reason instanceof WorkStopped) return { state: 'returned' };
  return { state: 'threw', code: signal.aborted ? 'too_long' : 'threw' };
}

async function tryOnce(taker: WorkTaker, job: WorkJob): Promise<TryOutcome> {
  try {
    job.signal.throwIfAborted();
    const taking = async () => workEnd.parse(await taker.take(job));
    return await Promise.race([taking(), cutOff(job.signal)]);
  } catch (e) {
    log.warn(`${nameOf(taker, job)}: ${errorMessage(e)}`);
    return outcomeOfError(job.signal);
  }
}

async function giveUp(taker: WorkTaker, job: WorkJob, why: GivingUp): Promise<WorkFinish> {
  const { code, facts } = why;
  try {
    const waited = await taker.gaveUp(job, code);
    return waited ? { state: 'failed', code } : { state: 'done' };
  } catch (e) {
    log.error(`${nameOf(taker, job)}: could not be given up: ${errorMessage(e)}`);
    return giveUpFailed(code, facts);
  }
}

/**
 * One try of a claimed item, whatever delivered it: hands it to its taker within the spec's limit
 * and says what to store. Never throws. An item that was started more often than it has tries
 * killed the process each time: only `gaveUp` runs.
 */
export async function runTurn(input: TurnInput): Promise<WorkFinish> {
  const { taker, item } = input;
  const { pausesMs, limitMs, payload } = taker.spec;
  const parsed = payload.safeParse(item.payload);
  if (!parsed.success) return { state: 'failed', code: 'bad_payload' };

  const signal = AbortSignal.any([input.stopping, AbortSignal.timeout(limitMs)]);
  const job: WorkJob = { item: item.id, attempt: item.tries, payload: parsed.data, signal };
  const facts: VerdictFacts = {
    item,
    pausesMs,
    restMs: input.restMs,
    now: input.now(),
    random: input.random,
  };
  const verdict: Verdict = startsTooLate(item, pausesMs)
    ? { state: 'give_up', code: item.code ?? 'stopped_midway' }
    : verdictOf(await tryOnce(taker, job), facts);
  if (verdict.state !== 'give_up') return verdict;
  return giveUp(taker, job, { code: verdict.code, facts });
}
