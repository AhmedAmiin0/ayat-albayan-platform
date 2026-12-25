import { Field, Input, t } from '@ab/web-kit';
import { PickSelect } from '@/features/crm/automations/PickSelect';
import type { ConditionFieldsProps } from './ConditionFields.types';
import { useConditionFields } from './use-condition-fields';

/** What the condition asks; its «نعم» and «لا» lists are edited in the column. */
export function ConditionFields(props: ConditionFieldsProps) {
  const v = useConditionFields(props);
  return (
    <>
      <PickSelect
        label={t.crm.automations.steps.condition}
        value={v.kind}
        options={v.kinds}
        onPick={v.setKind}
      />
      {v.tag !== null && (
        <PickSelect
          label={t.crm.automations.tag}
          value={v.tag}
          options={v.tags}
          onPick={v.setTag}
        />
      )}
      {v.stage !== null && (
        <PickSelect
          label={t.crm.automations.stage}
          value={v.stage}
          options={v.stages}
          onPick={v.setStage}
        />
      )}
      {v.value !== null && (
        <Field label={t.crm.automations.value}>
          {(control) => <Input {...control} value={v.value ?? ''} onChange={v.setValue} />}
        </Field>
      )}
    </>
  );
}
