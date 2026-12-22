import { View } from 'react-native';
import { Button, ButtonRow, space, t } from '@ab/mobile-kit';
import { FieldValueInput } from '@/inbox/leads/crm/contacts/parts/FieldValueInput';
import type { FieldEditorProps } from './FieldEditor.types';

/** One value being edited by its field's kind: save, clear or leave it. */
export function FieldEditor(p: FieldEditorProps) {
  return (
    <View testID="contact-field-editor" style={{ gap: space[2] }}>
      <FieldValueInput
        field={p.field}
        value={p.value}
        onChange={p.onChange}
        serverNow={p.serverNow}
      />
      <ButtonRow>
        <Button label={t.common.save} onPress={p.onSave} busy={p.busy} />
        <Button label={t.crm.contacts.phone.fields.clear} onPress={p.onClear} variant="ghost" />
        <Button label={t.common.cancel} onPress={p.onCancel} variant="ghost" />
      </ButtonRow>
    </View>
  );
}
