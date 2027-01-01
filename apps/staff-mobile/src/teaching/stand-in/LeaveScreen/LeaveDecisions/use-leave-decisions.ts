import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { nextLesson } from '@/teaching/stand-in/decision';
import type { LeaveDecisionsProps, LeaveDecisionsView } from './LeaveDecisions.types';

const M = t.hr.phone.lessons;

interface Told {
  saved: boolean;
  /** The lesson on screen left the list by itself. */
  gone: boolean;
  /** After a decision whose answer never came. */
  lost: boolean;
}

/** A lesson that left the list is told first: «saved» is about the one before it. */
const messageOf = ({ saved, gone, lost }: Told): string | null => {
  if (gone) return lost ? M.probablySaved : t.hr.standIn.errors.leave_decided;
  return saved ? M.savedAnd : null;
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
  const [lost, setLost] = useState<string | null>(null);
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
    message: messageOf({ saved, gone: row === null && at !== null, lost: lost === at }),
    finished: open.length === 0,
    onSaved: () => {
      setDecided((before) => (at === null ? before : [...before, at]));
      go(true);
    },
    onLost: () => setLost(at),
    onSkip: next === null ? null : () => go(false),
  };
}
