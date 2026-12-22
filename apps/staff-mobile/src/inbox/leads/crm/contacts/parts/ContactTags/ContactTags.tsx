import { View } from 'react-native';
import { Button, ErrorLine, Field, Note, Section, space, t } from '@ab/mobile-kit';
import { ActionRows } from '@/inbox/leads/crm/contacts/parts/ActionRows';
import { PickSheet } from '@/inbox/leads/crm/contacts/parts/PickSheet';
import { TAG_NAME_MAX } from '@/inbox/leads/crm/contacts/tag-name';
import type { ContactTagsProps } from './ContactTags.types';
import { useContactTags } from './use-contact-tags';

/** Tags on their tones: add and remove with contacts.edit, a new one with tags.manage. */
export function ContactTags(props: ContactTagsProps) {
  const s = useContactTags(props);
  return (
    <Section title={t.crm.contacts.phone.tags.title}>
      <View testID="contact-tags" style={{ gap: space[2] }}>
        {s.rows.length === 0 ? <Note>{t.crm.contacts.phone.tags.none}</Note> : null}
        <ActionRows rows={s.rows} />
        {props.editable ? (
          <Button label={t.crm.contacts.phone.tags.add} onPress={s.pick} variant="secondary" />
        ) : null}
        {props.editable && props.canCreate ? (
          <View style={{ gap: space[2] }}>
            <Field
              label={t.crm.contacts.phone.tags.newName}
              value={s.name}
              onChangeText={s.setName}
              maxLength={TAG_NAME_MAX}
              testID="tag-new"
            />
            <Button
              label={t.crm.contacts.phone.tags.create}
              onPress={s.create}
              busy={s.busy}
              variant="secondary"
            />
          </View>
        ) : null}
        {s.error && !s.picking ? <ErrorLine message={s.error} /> : null}
        <PickSheet
          open={s.picking}
          title={t.crm.contacts.phone.tags.add}
          testID="contact-tag-pick"
          choices={s.choices}
          read={s.read}
          confirm={t.crm.contacts.phone.tags.add}
          busy={s.busy}
          error={s.error}
          onConfirm={s.add}
          onClose={s.closePick}
        />
      </View>
    </Section>
  );
}
