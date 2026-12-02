import type { ClockCycle } from '@ab/time';
import { classroomErrorText, opensAtOf, opensAtText, useClock } from '@ab/web-kit';

/** A 403 with opens_at says when it opens; every other code has its own line. */
function problemText(error: unknown, cycle: ClockCycle): string {
  const opens = opensAtOf(error);
  return opens ? opensAtText(opens, cycle) : classroomErrorText(error);
}

/** The page's own words for a refused join, else the lesson's. */
export function useJoinProblem(error: unknown, problem: ((error: unknown) => string) | undefined) {
  const { cycle } = useClock();
  return problem ? problem(error) : problemText(error, cycle);
}
