import { CONDITION_KINDS, stageSchema, type ConditionTest } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { ChangeEvent } from 'react';
import { useTagOptions } from '@/features/crm/automations/api';
import type { ConditionFieldsProps } from './ConditionFields.types';
import { testOfKind } from './condition-test';

const kinds = CONDITION_KINDS.map((value) => ({
  value,
  label: t.crm.automations.conditions[value],
}));
const stages = stageSchema.options.map((value) => ({ value, label: t.enums.leadStatus[value] }));

export function useConditionFields({ step, onChange }: ConditionFieldsProps) {
  const test = step.test;
  const set = (next: ConditionTest) => onChange({ ...step, test: next });
  return {
    kind: test.kind,
    kinds,
    setKind: (kind: string) => set(testOfKind(kind)),
    tags: useTagOptions(),
    tag: test.kind === 'has_tag' ? test.tag_id : null,
    setTag: (tag: string) => set({ kind: 'has_tag', tag_id: tag }),
    stages,
    stage: test.kind === 'stage_is' ? test.stage : null,
    setStage: (stage: string) =>
      set({ kind: 'stage_is', stage: stageSchema.catch('new').parse(stage) }),
    value: test.kind === 'field_equals' ? test.value : null,
    setValue: (e: ChangeEvent<HTMLInputElement>) =>
      test.kind === 'field_equals' && set({ ...test, value: e.target.value }),
  };
}
