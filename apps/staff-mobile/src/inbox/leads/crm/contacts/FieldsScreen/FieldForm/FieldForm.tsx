import { View } from 'react-native';
import { Button, ButtonRow, ErrorLine, Field, Note, space, t } from '@ab/mobile-kit';
import { ActionRows } from '@/inbox/leads/crm/contacts/parts/ActionRows';
import { PillGroups } from '@/inbox/leads/crm/contacts/parts/PillGroups';
import type { FieldFormProps } from './FieldForm.types';

/** A field's name, its kind (fixed once made) and, for a list, its choices. */
export function FieldForm({ draft: d, onSave, busy, error }: FieldFormProps) {
  return (
    <View style={{ gap: space[2] }}>
      <Field
        label={t.crm.contacts.phone.fieldsScreen.name}
        value={d.name}
        onChangeText={d.setName}
        testID="field-name"
      />
      <PillGroups groups={d.kindGroups} />
      {d.kind === 'choice' ? (
        <View style={{ gap: space[2] }}>
          {d.savedNote ? <Note>{d.savedNote}</Note> : null}
          <Field
            label={t.crm.contacts.phone.fieldsScreen.choice}
            value={d.choice}
            onChangeText={d.setChoice}
            onSubmitEditing={d.addChoice}
            testID="field-choice"
          />
          <Button
            label={t.crm.contacts.phone.fieldsScreen.addChoice}
            onPress={d.addChoice}
            variant="secondary"
          />
          <ActionRows rows={d.choiceRows} />
        </View>
      ) : null}
      <ButtonRow>
        <Button
          label={d.editing ? t.common.save : t.crm.contacts.phone.fieldsScreen.create}
          onPress={onSave}
          busy={busy}
        />
        {d.editing ? <Button label={t.common.cancel} onPress={d.reset} variant="ghost" /> : null}
      </ButtonRow>
      {error ? <ErrorLine message={error} /> : null}
    </View>
  );
}
