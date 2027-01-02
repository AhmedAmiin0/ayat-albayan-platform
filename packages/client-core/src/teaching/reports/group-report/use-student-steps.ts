import { useState } from 'react';
import type {
  FormPhase,
  ReceivedReport,
  StudentSteps,
  StudentStepsInput,
  Told,
} from './group-report.types';
import { firstStep, leavingSteps, missingSteps, nextMissing, reportSteps } from './report-steps';

interface Open {
  current: string | undefined;
  turn: number;
  /** The report received last; the line over the forms is built from who is missing now. */
  received: ReceivedReport | null;
}

const NOTHING_TOLD: Told = { justSent: new Set(), phases: new Map() };

/** What the forms tell the row: a send that was answered, a send or a correction under way. */
function useTold() {
  const [told, setTold] = useState(NOTHING_TOLD);
  const received = (studentId: string) =>
    setTold((known) => ({ ...known, justSent: new Set([...known.justSent, studentId]) }));
  const tell = (studentId: string, phase: FormPhase | null) =>
    setTold((known) => {
      if ((known.phases.get(studentId) ?? null) === phase) return known;
      const others = [...known.phases].filter(([id]) => id !== studentId);
      return { ...known, phases: new Map(phase ? [...others, [studentId, phase]] : others) };
    });
  return { told, received, tell };
}

/** The row of students over a lesson's report form, one for the web, the link and the phone. */
export function useStudentSteps({ entries, asked }: StudentStepsInput): StudentSteps {
  const { told, received, tell } = useTold();
  const steps = reportSteps(entries, told);
  const missing = missingSteps(steps);
  const leaving = leavingSteps(steps);
  const [open, setOpen] = useState<Open>(() => ({
    current: firstStep(steps, asked)?.id,
    turn: 0,
    received: null,
  }));
  const pick = (studentId: string) =>
    setOpen((o) => ({ ...o, current: studentId, received: null }));
  const sent = (report: ReceivedReport) => {
    const id = report.student_id;
    if (steps.find((s) => s.id === id)?.sent !== false) return;
    received(id);
    const next = nextMissing(steps, id)?.id ?? id;
    setOpen((o) => {
      // A slow answer never pulls the teacher out of the form they opened meanwhile.
      if (o.current !== id) return { ...o, received: report };
      // One student: the confirmation stands at the send button, where the teacher is.
      const turn = o.turn + Number(steps.length > 1);
      return { current: next, turn, received: report };
    });
  };
  const notice = steps.find((s) => s.id === open.received?.student_id);
  const forgotten = [...leaving.edited, ...leaving.missing][0];
  return {
    steps,
    // The open student may have been taken off the lesson since: never an empty page.
    current: firstStep(steps, open.current),
    sentCount: steps.filter((s) => s.sent).length,
    missing,
    notice: notice
      ? { name: notice.name, editUntil: open.received?.edit_until ?? null }
      : null,
    turn: open.turn,
    leaving,
    asks: steps.length > 1 && forgotten !== undefined,
    pick,
    sent,
    tell,
    stay: () =>
      setOpen((o) => ({ current: forgotten?.id ?? o.current, turn: o.turn + 1, received: null })),
  };
}
