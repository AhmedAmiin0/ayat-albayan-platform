import { windowStateAt } from '@ab/client-core';
import type { JoinState } from '@ab/schedule';
import { classroomErrorText, opensAtText, t } from '@ab/web-kit';
import { z } from 'zod';
import type { RefusalClock, RefusedWindow } from './refused-window.types';

/** join_not_open_yet names only the opening: that refusal never means the lesson is over. */
const NO_END = '9999-12-31T23:59:59.000Z';
const edgesSchema = z.object({
  body: z.object({
    opens_at: z.iso.datetime({ offset: true }),
    closes_at: z.iso.datetime({ offset: true }).default(NO_END),
  }),
});

/** Null for a refusal that names no window. */
export function refusedWindow(error: unknown, { now, cycle }: RefusalClock): RefusedWindow | null {
  const edges = edgesSchema.safeParse(error);
  if (!edges.success) return null;
  const { body } = edges.data;
  const state = windowStateAt(body, now);
  return { state, opens: opensAtText(body.opens_at, cycle, now) };
}

const opening = (opens: string): string => opens;
const over = (): string => t.classroom.closedHint;
const LINE: Record<JoinState, (opens: string) => string | null> = {
  early: opening,
  open: () => null,
  closed: over,
};
/** At the refusal itself: one that did not come too late came too early, whatever a clock says. */
const NOTICE: Record<JoinState, (opens: string) => string> = {
  early: opening,
  open: opening,
  closed: over,
};

/** A refused lesson join in one line; null once the time it named has come. */
export function refusedText(error: unknown, clock: RefusalClock): string | null {
  const refused = refusedWindow(error, clock);
  return refused ? LINE[refused.state](refused.opens) : classroomErrorText(error);
}

/** refusedText for a page that reads the refusal once: `clock.now` is when it came. */
export function refusedNotice(error: unknown, clock: RefusalClock): string {
  const refused = refusedWindow(error, clock);
  return refused ? NOTICE[refused.state](refused.opens) : classroomErrorText(error);
}
