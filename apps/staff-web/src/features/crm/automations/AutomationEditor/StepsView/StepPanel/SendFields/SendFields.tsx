import { Field, Input, t } from '@ab/web-kit';
import { PickSelect } from '@/features/crm/automations/PickSelect';
import type { SendFieldsProps } from './SendFields.types';
import { useSendFields } from './use-send-fields';

/** An approved template (with the first name and its fallback), a text, or a text with buttons. */
export function SendFields(props: SendFieldsProps) {
  const v = useSendFields(props);
  return (
    <>
      <PickSelect
        label={t.crm.automations.messageKind}
        value={v.kind}
        options={v.kinds}
        onPick={v.setKind}
      />
      {v.template !== null && (
        <>
          <PickSelect
            label={t.crm.automations.template}
            value={v.template}
            options={v.templates}
            onPick={v.setTemplate}
          />
          <Field label={t.crm.automations.fallback} hint={t.crm.automations.firstName}>
            {(control) => <Input {...control} value={v.fallback} onChange={v.setFallback} />}
          </Field>
        </>
      )}
      {v.text !== null && (
        <Field label={t.crm.automations.text}>
          {(control) => (
            <Input {...control} value={v.text ?? ''} onChange={v.setText} maxLength={1000} />
          )}
        </Field>
      )}
      {v.buttons !== null && (
        <Field label={t.crm.automations.buttonsList}>
          {(control) => <Input {...control} value={v.buttons ?? ''} onChange={v.setButtons} />}
        </Field>
      )}
    </>
  );
}
