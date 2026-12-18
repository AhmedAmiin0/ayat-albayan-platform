import { Select, t } from '@ab/web-kit';
import type { AssignPickerProps } from './AssignPicker.types';
import { pickedId } from './assign-picker.helpers';

/** Assign or reassign (inbox.assign) to someone of the team. */
export function AssignPicker(props: AssignPickerProps) {
  return (
    <Select
      aria-label={t.crm.inbox.actions.assignTitle}
      value={props.value ?? ''}
      disabled={props.disabled}
      onChange={(e) => props.onPick(pickedId(e.target.value))}
      className="w-auto"
    >
      <option value="">{t.crm.inbox.screen.unassign}</option>
      {props.people.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </Select>
  );
}
