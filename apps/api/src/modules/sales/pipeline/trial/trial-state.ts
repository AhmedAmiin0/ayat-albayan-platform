import type { PipelineTrial, PipelineTrialState, TrialOutcome } from '@ab/shared';
import { trialOutcome, upcomingTrial } from '@ab/shared';
import type { TrialLesson } from './trial-state.types';

type Counted = Exclude<TrialOutcome, 'moved'>;

/** Which outcomes answer which state, in the order the first match wins (docs/77 «The facts»). */
const ORDER: readonly { state: PipelineTrialState; outcomes: readonly Counted[] }[] = [
  { state: 'ahead', outcomes: ['upcoming'] },
  { state: 'attended', outcomes: ['attended'] },
  { state: 'awaiting', outcomes: ['awaiting'] },
  { state: 'missed', outcomes: ['absent', 'cancelled'] },
];

const NONE: PipelineTrial = { state: 'none', starts_at: null, ends_at: null };

/** The trial state of a lead's family from its trial lessons, at the server's `now`. */
export function trialState(lessons: readonly TrialLesson[], now: Date): PipelineTrial {
  const outcomes = lessons.map((lesson) => ({
    lesson,
    outcome: trialOutcome({ ...lesson, now }),
  }));
  const hit = ORDER.find(({ outcomes: wanted }) =>
    outcomes.some(({ outcome }) => wanted.some((w) => w === outcome)),
  );
  if (!hit) return NONE;
  const matching = outcomes
    .filter(({ outcome }) => hit.outcomes.some((w) => w === outcome))
    .map(({ lesson }) => lesson);
  return named(hit.state, hit.state === 'ahead' ? upcomingTrial(matching, now) : matching[0]);
}

function named(state: PipelineTrialState, shown: TrialLesson | null | undefined): PipelineTrial {
  return { state, starts_at: shown?.starts_at ?? null, ends_at: shown?.ends_at ?? null };
}
