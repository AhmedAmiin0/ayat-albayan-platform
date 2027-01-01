import { useState } from 'react';

/**
 * The day the calendar draws: the last settled period's day while the next period loads, so the
 * kept lessons stay on their own days instead of an empty next period.
 */
export function useKeptDate(date: string, updating: boolean): string {
  const [kept, setKept] = useState(date);
  // React's adjust-state-while-rendering pattern: no effect, no extra frame.
  if (!updating && kept !== date) setKept(date);
  return updating ? kept : date;
}
