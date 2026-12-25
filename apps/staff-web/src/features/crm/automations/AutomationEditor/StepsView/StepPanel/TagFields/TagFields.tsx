import { t } from '@ab/web-kit';
import { PickSelect } from '@/features/crm/automations/PickSelect';
import type { TagFieldsProps } from './TagFields.types';
import { useTagFields } from './use-tag-fields';

/** Add or remove one tag; the removal is written as the person who switched the automation on. */
export function TagFields(props: TagFieldsProps) {
  const v = useTagFields(props);
  return (
    <>
      <PickSelect
        label={t.crm.automations.steps.tag}
        value={props.step.op}
        options={v.ops}
        onPick={v.setOp}
      />
      <PickSelect
        label={t.crm.automations.tag}
        value={props.step.tag_id}
        options={v.tags}
        onPick={v.setTag}
      />
    </>
  );
}
