import { stepByKey, type AutomationDraft, type AutomationStep, type StepKind } from '@ab/shared';
import { useState } from 'react';
import {
  insertStep,
  newStep,
  removeStep,
  replaceStep,
  type InsertAt,
} from '@/features/crm/automations/tree';
import type { EditorDraft } from './AutomationEditor.types';

/** The working copy over the server's draft; a picked step opens in the panel. */
export function useEditorDraft(saved: AutomationDraft | undefined): EditorDraft {
  const [edits, setEdits] = useState<AutomationDraft | null>(null);
  const [pickedKey, pick] = useState<string | null>(null);
  const draft = edits ?? saved ?? null;
  const steps = draft?.steps ?? [];
  const withSteps = (next: AutomationStep[]) => {
    if (draft !== null) setEdits({ ...draft, steps: next });
  };
  const add = (at: InsertAt, kind: StepKind) => {
    const step = newStep(kind, steps);
    withSteps(insertStep(steps, at, step));
    pick(step.key);
  };
  const remove = (key: string) => {
    withSteps(removeStep(steps, key));
    pick(null);
  };
  return {
    draft,
    dirty: edits !== null,
    change: setEdits,
    reset: () => setEdits(null),
    pickedKey,
    pick,
    picked: pickedKey === null ? null : stepByKey(steps, pickedKey),
    add,
    replace: (step) => withSteps(replaceStep(steps, step)),
    remove,
  };
}
