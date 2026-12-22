import { FormAlert, t } from '@ab/web-kit';
import type { ContactTagsProps } from './ContactTags.types';
import { TagAdd } from './TagAdd';
import { TagChips } from './TagChips';
import { useContactTags } from './use-contact-tags';

/** Adding and removing need contacts.edit; making a new tag inline also needs tags.manage. */
export function ContactTags(props: ContactTagsProps) {
  const v = useContactTags(props);
  return (
    <section aria-label={t.crm.contacts.web.contact.tags} className="grid gap-2">
      <h3 className="text-xs font-semibold text-ink-2">{t.crm.contacts.web.contact.tags}</h3>
      <TagChips chips={v.chips} removable={v.editable} busy={v.busy} onRemove={v.remove} />
      {v.canPick && (
        <TagAdd
          label={t.crm.contacts.web.contact.addTag}
          options={v.free}
          value={v.picked}
          onChange={v.setPicked}
          onAdd={v.addPicked}
          addLabel={t.common.add}
          disabled={!v.canAddPicked}
        />
      )}
      {v.inline && (
        <TagAdd
          label={t.crm.contacts.web.contact.newTagName}
          options={null}
          value={v.name}
          onChange={v.setName}
          onAdd={v.addNew}
          addLabel={t.crm.contacts.web.contact.createTag}
          disabled={!v.canAddNew}
        />
      )}
      {v.error && <FormAlert>{v.error}</FormAlert>}
    </section>
  );
}
