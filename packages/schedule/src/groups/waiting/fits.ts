import { type SeatRefusal, seatRefusals } from '../seats';
import type { FitAsk } from './waiting.types';

/**
 * What stands against this child here, judged like a seat the office opens. The rule for girls is
 * left out: only turnKind knows whether the office may still be asked.
 */
export function refusalsToFit({ child, teacher, ...ask }: FitAsk): SeatRefusal[] {
  return seatRefusals({
    ...ask,
    child: { gender: child.gender, age: child.age, isSeated: false, hasOffer: false },
    isTeacherApproved: teacher.isApproved,
    mayPair: true,
  });
}
