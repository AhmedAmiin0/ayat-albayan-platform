import { useRef } from 'react';
import type { MicProblem } from '../../model/mic';

/** Each reason once per visit, however often it is met. */
export function useReportOnce(report: (problem: MicProblem) => void) {
  const reported = useRef(new Set<MicProblem>());
  return (next: MicProblem | null) => {
    if (!next || reported.current.has(next)) return;
    reported.current.add(next);
    report(next);
  };
}
