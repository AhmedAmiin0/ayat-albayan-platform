import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { nextLesson } from '@/teaching/stand-in/decision';
import type { LeaveDecisionsProps, LeaveDecisionsView } from './LeaveDecisions.types';

const M = t.hr.phone.lessons;

/** A lesson that left the list by itself is told first: «saved» is about the one before it. */
const messageOf = (saved: boolean, gone: boolean): string | null => {
  const done = saved ? M.savedAnd : null;
  return gone ? t.hr.standIn.errors.leave_decided : done;
};

/**
 * Keeps the lesson on screen by its id: a list read again may drop it because somebody else
 * decided, and then no other lesson may slide under the person's finger.
 */
export function useLeaveDecisions(props: LeaveDecisionsProps): LeaveDecisionsView {
  const [at, setAt] = useState(() => nextLesson(props.rows));
  // The saved ones stay away even when the list could not be read again after the save.
  const [decided, setDecided] = useState<readonly string[]>([]);
  const [saved, setSaved] = useState(false);
  const open = props.rows.filter((row) => !decided.includes(row.lesson.id));
  const here = open.findIndex((row) => row.lesson.id === at);
  const next = nextLesson(open, at);
  const go = (justSaved: boolean) => {
    setSaved(justSaved);
    setAt(next);
    props.onStep();
  };
  const row = open[here] ?? null;
  return {
    row,
    place: M.place.replace('{n}', String(here + 1)).replace('{of}', String(open.length)),
    message: messageOf(saved, row === null && at !== null),
    finished: open.length === 0,
    onSaved: () => {
      setDecided((before) => (at === null ? before : [...before, at]));
      go(true);
    },
    onSkip: next === null ? null : () => go(false),
  };
}
