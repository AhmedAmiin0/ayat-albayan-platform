import { STAFF_IMPORT_MAX } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { hrErrorText, staffWrites, useHrWrite } from '@/features/people/staff/api';
import { candidateKey } from '@/features/people/staff/records/StaffPage/StaffActions/candidates';
import type { ExistingDialogProps, ImportOutcome } from './ExistingDialog.types';
import { importBody, outcomeOf } from './existing-dialog.helpers';

/** Everybody is chosen at first, so what is kept is who was taken out. */
export function useExistingDialog({ candidates }: ExistingDialogProps) {
  const [out, setOut] = useState<readonly string[]>([]);
  const [outcome, setOutcome] = useState<ImportOutcome | null>(null);
  const save = useHrWrite(staffWrites.importPeople);
  const shown = candidates.slice(0, STAFF_IMPORT_MAX);
  const chosen = shown.filter((one) => !out.includes(candidateKey(one)));
  const isAll = chosen.length === shown.length;
  const send = () =>
    save.mutate(importBody(chosen), {
      onSuccess: (result) => setOutcome(outcomeOf(result, chosen)),
    });
  const toggle = (key: string) =>
    setOut(out.includes(key) ? out.filter((one) => one !== key) : [...out, key]);
  return {
    words: t.hr.existing,
    outcome,
    list: {
      people: shown,
      hasMore: candidates.length > shown.length,
      isAll,
      isChosen: (key: string) => !out.includes(key),
      onToggle: toggle,
      onToggleAll: () => setOut(isAll ? shown.map(candidateKey) : []),
    },
    actions: { count: chosen.length, busy: save.isPending, onSend: send },
    error: hrErrorText(save.error),
  };
}
