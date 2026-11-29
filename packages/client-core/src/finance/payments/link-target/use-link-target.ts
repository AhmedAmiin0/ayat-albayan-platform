import type { PaymentLinkQuoteView } from '@ab/shared';
import { useState } from 'react';
import { linkTarget } from './link-target';
import type { LinkTarget, TargetPick } from './link-target.types';

/** What the link pays: one of the student's open unpaid packages (preselected) or a new one. */
export function useLinkTarget(
  studentId: string,
  quote: PaymentLinkQuoteView | undefined,
): LinkTarget & { pick: (id: string) => void } {
  const [picked, setPicked] = useState<TargetPick | null>(null);
  return {
    ...linkTarget(quote, { studentId, picked }),
    pick: (id: string) => setPicked({ studentId, id }),
  };
}
