import type { JoinState } from '@ab/schedule';
import { classroomErrorText, t } from '@ab/web-kit';
import {
  refusedWindow,
  type RefusalClock,
} from '@/features/teaching/classroom/join/refused-window';
import type { Door } from './GuestDoor.types';

const G = t.classroom.guest;

/**
 * The button is never off: staff may open the room before the time of the last refusal, and after
 * the end the server lets a child back while the teacher is inside.
 */
const DOORS: Record<JoinState, (opens: string) => Door> = {
  early: (opens) => ({ alert: opens, hint: null }),
  open: () => ({ alert: null, hint: G.openNow }),
  closed: () => ({ alert: G.over, hint: null }),
};

const said = (alert: string | null): Door => ({ alert, hint: null });

/** A lesson's refused join, as the server's clock reads the edges it answered with. */
function refusedDoor(error: unknown, clock: RefusalClock): Door {
  const refused = refusedWindow(error, clock);
  return refused ? DOORS[refused.state](refused.opens) : said(classroomErrorText(error));
}

interface DoorInput extends RefusalClock {
  error: unknown;
  problem?: ((error: unknown) => string) | undefined;
}

export function doorOf({ error, problem, ...clock }: DoorInput): Door {
  if (error === null) return said(null);
  return problem ? said(problem(error)) : refusedDoor(error, clock);
}
