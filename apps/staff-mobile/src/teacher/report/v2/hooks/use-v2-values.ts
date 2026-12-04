import {
  v2ValuesOf,
  type Program,
  type ReportContent,
  type ReportView,
  type V2Values,
} from '@ab/shared';
import { useState } from 'react';
import { storedWords } from './v2-words';

/** The v2 form's values and the problem shown under it; any edit clears the problem. */
export function useV2Values(report: ReportView, studentProgram: Program) {
  const [values, setValues] = useState<V2Values>(() =>
    v2ValuesOf(report, studentProgram, storedWords()),
  );
  const [problem, setProblem] = useState<string | null>(null);
  const update = (patch: Partial<V2Values>) => {
    setProblem(null);
    setValues((v) => ({ ...v, ...patch }));
  };
  const edit = (change: (c: ReportContent) => ReportContent) => {
    setProblem(null);
    setValues((v) => ({ ...v, content: change(v.content) }));
  };
  const reset = (view: ReportView) => setValues(v2ValuesOf(view, studentProgram, storedWords()));
  return { values, problem, setProblem, update, edit, reset };
}
