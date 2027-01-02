import { useState } from 'react';
import { useTimeout } from '@ab/web-kit/lib/time/use-timeout';

/** A device that needs no question opens well within this. */
const QUESTION_MS = 5000;

export function useBrowserQuestion() {
  const [late, setLate] = useState(false);
  useTimeout(() => setLate(true), late ? null : QUESTION_MS);
  return { late };
}
