import type { LeaveChoice } from '@ab/shared';
import type {
  DecisionResult,
  LeaveDecision,
  LeaveLessonMutations,
  SaveDecisionsAsk,
} from './stand-in.types';

async function saveOne<C extends LeaveChoice>(
  writes: LeaveLessonMutations,
  { choice, input }: LeaveDecision<C>,
): Promise<DecisionResult> {
  const lessonId = input.lesson.id;
  try {
    await writes[choice].mutationFn(input);
    return { lessonId, saved: true };
  } catch (error) {
    return { lessonId, saved: false, error };
  }
}

/**
 * Saves one decision after the other (docs/81 §5.3): each row answers for itself as soon as it is
 * known, a refused one stays open and the rest go on, so a stop in the middle loses nothing.
 */
export const saveDecisions = ({
  writes,
  decisions,
  onResult,
}: SaveDecisionsAsk): Promise<DecisionResult[]> =>
  decisions.reduce<Promise<DecisionResult[]>>(async (before, decision) => {
    const results = await before;
    const result = await saveOne(writes, decision);
    onResult?.(result);
    return [...results, result];
  }, Promise.resolve([]));
