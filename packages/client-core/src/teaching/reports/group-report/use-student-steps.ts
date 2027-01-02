import { useState } from 'react';
import type { StudentSteps, StudentStepsInput, SentNotice } from './group-report.types';
import { firstStep, missingSteps, nextMissing, reportSteps } from './report-steps';

interface Open {
  current: string | undefined;
  turn: number;
  notice: SentNotice | null;
}

/** The row of students over a lesson's report form, one for the web, the link and the phone. */
export function useStudentSteps({ entries, asked }: StudentStepsInput): StudentSteps {
  const [justSent, setJustSent] = useState<ReadonlySet<string>>(new Set());
  const steps = reportSteps(entries, justSent);
  const missing = missingSteps(steps);
  const [open, setOpen] = useState<Open>(() => ({
    current: firstStep(steps, asked)?.id,
    turn: 0,
    notice: null,
  }));
  const pick = (studentId: string) => setOpen((o) => ({ ...o, current: studentId, notice: null }));
  const sent = (studentId: string) => {
    const step = missing.find((s) => s.id === studentId);
    if (!step) return;
    const left = missing.filter((s) => s !== step).map((s) => s.name);
    const next = nextMissing(reportSteps(entries, new Set([...justSent, studentId])), studentId);
    setJustSent((known) => new Set([...known, studentId]));
    setOpen((o) => {
      const notice = { name: step.name, left };
      // A slow answer never pulls the teacher out of the form they opened meanwhile.
      if (o.current !== studentId) return { ...o, notice };
      return { current: next?.id ?? studentId, turn: o.turn + 1, notice };
    });
  };
  return {
    steps,
    // The open student may have been taken off the lesson since: never an empty page.
    current: firstStep(steps, open.current)?.id,
    sentCount: steps.length - missing.length,
    missing,
    notice: open.notice,
    turn: open.turn,
    asks: missing.length > 0 && missing.length < steps.length,
    pick,
    sent,
    writeMissing: () =>
      setOpen((o) => ({ current: missing[0]?.id ?? o.current, turn: o.turn + 1, notice: null })),
  };
}
