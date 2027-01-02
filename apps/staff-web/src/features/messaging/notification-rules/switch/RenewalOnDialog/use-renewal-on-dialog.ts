import { renewalPreviewQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { call } from '@ab/web-kit';
import { failureText } from '@/features/messaging/notification-rules/rule-text';
import type { RenewalOnDialogProps } from './RenewalOnDialog.types';
import { isNotBuiltIn, problemWords } from './renewal-on-dialog.helpers';

export function useRenewalOnDialog({ row, onClose }: RenewalOnDialogProps) {
  const preview = useQuery(renewalPreviewQuery(call));
  const problemsId = useId();
  const problems = problemWords(preview);
  const isHeld = problems.length > 0;
  return {
    preview,
    isListed: !isNotBuiltIn(preview.error),
    problems,
    problemsId,
    heldBy: isHeld ? problemsId : undefined,
    mayConfirm: preview.data !== undefined && !isHeld && !row.saving,
    confirm: () => row.setEnabled({ on: true, onDone: onClose }),
    refused: row.failure === null ? null : failureText(row.failure),
  };
}
