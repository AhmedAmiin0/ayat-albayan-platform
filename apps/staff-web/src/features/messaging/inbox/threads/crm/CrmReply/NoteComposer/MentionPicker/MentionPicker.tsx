import { Select, t } from '@ab/web-kit';
import type { MentionPickerProps } from './MentionPicker.types';
import { pickPerson } from './mention-picker.helpers';

/** Mentions a colleague with @: they get a bell, never a push. */
export function MentionPicker(props: MentionPickerProps) {
  if (props.people.length === 0) return null;
  return (
    <Select
      aria-label={t.crm.inbox.screen.mention}
      value=""
      onChange={(e) => pickPerson(e.target.value, props)}
      className="w-auto"
    >
      <option value="">@</option>
      {props.people.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </Select>
  );
}
