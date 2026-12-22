import { Button, Input, t } from '@ab/web-kit';
import { OptionSelect } from '@/features/messaging/contacts/OptionSelect';
import type { TagAddProps } from './TagAdd.types';

/** Adds a tag: picked from the live tags, or typed as a new one (tags.manage). */
export function TagAdd(props: TagAddProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {props.options === null ? (
        <Input
          aria-label={props.label}
          placeholder={t.crm.contacts.web.contact.newTag}
          value={props.value}
          maxLength={60}
          onChange={(e) => props.onChange(e.target.value)}
          className="w-48"
        />
      ) : (
        <OptionSelect
          label={props.label}
          placeholder={props.label}
          options={props.options}
          value={props.value}
          onChange={props.onChange}
        />
      )}
      <Button variant="secondary" size="sm" disabled={props.disabled} onClick={props.onAdd}>
        {props.addLabel}
      </Button>
    </div>
  );
}
