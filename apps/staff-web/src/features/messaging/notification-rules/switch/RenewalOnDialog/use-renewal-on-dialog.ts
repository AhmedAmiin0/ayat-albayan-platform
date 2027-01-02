import { renewalPreviewQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { call, t } from '@ab/web-kit';
import { useCatalogue } from '@/features/messaging/notification-catalogue';
import { failureText, fillText } from '@/features/messaging/notification-rules/rule-text';
import type { RenewalOnDialogProps } from './RenewalOnDialog.types';
import { bellOffText, heldByOf, isNotBuiltIn, problemWords } from './renewal-on-dialog.helpers';

const { name } = t.notificationCatalogue.entries.package_renewal;

export function useRenewalOnDialog({ row, onClose }: RenewalOnDialogProps) {
  const preview = useQuery(renewalPreviewQuery(call));
  const catalogue = useCatalogue();
  const [isStopped, setStopped] = useState(false);
  const problemsId = useId();
  const oldId = useId();
  const problems = problemWords(preview);
  const heldBy = heldByOf({ problems, isStopped }, { problems: problemsId, old: oldId });
  return {
    title: fillText(t.notificationRules.familyOn.title, { name }),
    preview,
    isListed: !isNotBuiltIn(preview.error),
    problems,
    problemsId,
    old: { id: oldId, isStopped, onStopped: setStopped },
    bellOff: bellOffText(catalogue.data),
    yes: {
      heldBy,
      isReady: preview.data !== undefined && heldBy === undefined && !row.saving,
      confirm: () => row.setEnabled({ on: true, onDone: onClose }),
    },
    refused: row.failure === null ? null : failureText(row.failure),
  };
}
