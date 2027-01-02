import { STAFF_IMPORT_MAX, type StaffCandidate } from '@ab/shared';
import { useRef, useState } from 'react';
import { t, useFocusOnChange } from '@ab/web-kit';
import { hrErrorText, useHrWrite } from '@/features/people/staff/api';
import type { ExistingDialogProps, ImportOutcome } from './ExistingDialog.types';
import { choiceOf, importPeople, outcomeOf } from './existing-dialog.helpers';

/** Most are chosen at first, so what is kept is whose box was pressed. */
export function useExistingDialog({ candidates, onClose }: ExistingDialogProps) {
  const [pressed, setPressed] = useState<readonly string[]>([]);
  const [outcome, setOutcome] = useState<ImportOutcome | null>(null);
  const save = useHrWrite(importPeople, (result, asked) => setOutcome(outcomeOf(result, asked)));
  const said = useRef<HTMLParagraphElement>(null);
  useFocusOnChange(said, outcome);
  const shown = candidates.slice(0, STAFF_IMPORT_MAX);
  const { chosen, isAll, pressedByAll, hasFirst, hasOthers } = choiceOf(shown, pressed);
  const toggle = (key: string) =>
    setPressed(pressed.includes(key) ? pressed.filter((one) => one !== key) : [...pressed, key]);
  return {
    words: t.hr.existing,
    outcome,
    said,
    list: {
      people: shown,
      hasMore: candidates.length > shown.length,
      all: hasFirst ? { isAll, hasOthers, onToggle: () => setPressed(pressedByAll) } : null,
      isChosen: (one: StaffCandidate) => chosen.includes(one),
      onToggle: toggle,
    },
    /** Who was left out is said by the answer, so the dialog waits for it. */
    leave: () => (save.isPending && outcome === null ? undefined : onClose()),
    actions: {
      count: chosen.length,
      busy: save.isPending,
      onSend: () => save.mutate({ chosen, shown }),
    },
    error: hrErrorText(save.error),
  };
}
