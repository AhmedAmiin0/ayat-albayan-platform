import { STEP_KINDS, stepKindSchema } from '@ab/shared';
import { t } from '@ab/web-kit';
import { useId, type ChangeEvent } from 'react';
import type { AddStepProps } from './AddStep.types';

const kinds = STEP_KINDS.map((value) => ({ value, label: t.crm.automations.steps[value] }));

export function useAddStep({ at, onAdd }: AddStepProps) {
  const onPick = (e: ChangeEvent<HTMLSelectElement>) => {
    const kind = stepKindSchema.safeParse(e.target.value);
    if (kind.success) onAdd(at, kind.data);
  };
  return { id: useId(), kinds, onPick };
}
