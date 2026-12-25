import { t } from '@ab/web-kit';
import { PickSelect } from '@/features/crm/automations/PickSelect';
import type { AssignFieldsProps } from './AssignFields.types';
import { useAssignFields } from './use-assign-fields';

/** The contact's newest chat to a chosen person, or by turn among the available. */
export function AssignFields(props: AssignFieldsProps) {
  const v = useAssignFields(props);
  return (
    <PickSelect
      label={t.crm.automations.steps.assign}
      value={props.step.to}
      options={v.options}
      onPick={v.setTo}
    />
  );
}
