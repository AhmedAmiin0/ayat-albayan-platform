import { Field, Input, t } from '@ab/web-kit';
import { PickSelect } from '@/features/crm/automations/PickSelect';
import type { TriggerFieldsProps } from './TriggerFields.types';
import { useTriggerFields } from './use-trigger-fields';

/** The start: a tag added or a new message; the stage and the schedule are listed, not ready. */
export function TriggerFields(props: TriggerFieldsProps) {
  const v = useTriggerFields(props);
  return (
    <>
      <PickSelect
        label={t.crm.automations.start}
        value={v.kind}
        options={v.kinds}
        onPick={v.setKind}
        disabled={v.notReady}
      />
      {v.tag !== null && (
        <PickSelect
          label={t.crm.automations.triggerTag}
          value={v.tag}
          options={v.tags}
          onPick={v.setTag}
        />
      )}
      {v.match !== null && (
        <PickSelect
          label={t.crm.automations.messageMatch_label}
          value={v.match}
          options={v.matches}
          onPick={v.setMatch}
        />
      )}
      {v.words !== null && (
        <Field label={t.crm.automations.messageWords}>
          {(control) => <Input {...control} value={v.words ?? ''} onChange={v.setWords} />}
        </Field>
      )}
    </>
  );
}
