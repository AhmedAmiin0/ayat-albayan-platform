import { windowStateAt } from '@ab/client-core';
import type { JoinState } from '@ab/schedule';
import { classroomErrorText, opensAtText, t } from '@ab/web-kit';
import type { ClockCycle } from '@ab/time';
import { z } from 'zod';
import type { Door } from './GuestDoor.types';

const G = t.classroom.guest;

/** join_not_open_yet names only the opening: that refusal never means the lesson is over. */
const NO_END = '9999-12-31T23:59:59.000Z';
const edgesSchema = z.object({
  body: z.object({
    opens_at: z.iso.datetime({ offset: true }),
    closes_at: z.iso.datetime({ offset: true }).default(NO_END),
  }),
});

/** After the end the button stays on: the server lets a child back while the teacher is inside. */
const DOORS: Record<JoinState, (opens: string) => Door> = {
  early: (opens) => ({ alert: opens, hint: t.studentLink.page.autoHint, waits: true }),
  open: () => ({ alert: null, hint: G.openNow, waits: false }),
  closed: () => ({ alert: G.over, hint: null, waits: false }),
};

const said = (alert: string | null): Door => ({ alert, hint: null, waits: false });

/** A lesson's refused join, as the server's clock reads the edges it answered with. */
function refusedDoor(error: unknown, now: Date, cycle: ClockCycle): Door {
  const edges = edgesSchema.safeParse(error);
  if (!edges.success) return said(classroomErrorText(error));
  const { body } = edges.data;
  return DOORS[windowStateAt(body, now)](opensAtText(body.opens_at, cycle));
}

interface DoorInput {
  error: unknown;
  problem?: ((error: unknown) => string) | undefined;
  now: Date;
  cycle: ClockCycle;
}

export function doorOf({ error, problem, now, cycle }: DoorInput): Door {
  if (error === null) return said(null);
  return problem ? said(problem(error)) : refusedDoor(error, now, cycle);
}
