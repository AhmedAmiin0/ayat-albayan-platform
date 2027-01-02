import type { ReportFormEntry, ReportView } from '@ab/shared';
import { useState } from 'react';
import { ReportEntryCard } from '@/teacher/report/components/ReportEntryCard';
import { ReportEntryCardV2 } from '@/teacher/report/v2';

const keyOf = ({ id, version, form_version }: ReportView): string =>
  [id, version, form_version].join(':');

/**
 * The card copies what it reads once. Its key moves on to a newer read only when the card asks for
 * it (useStartAgain): a read never takes away words the server does not have.
 */
export function useEntryForm({ report }: ReportFormEntry) {
  const [started, setStarted] = useState(report);
  return {
    cardKey: keyOf(started),
    Card: started.form_version === 2 ? ReportEntryCardV2 : ReportEntryCard,
    startAgain: () => setStarted(report),
  };
}
