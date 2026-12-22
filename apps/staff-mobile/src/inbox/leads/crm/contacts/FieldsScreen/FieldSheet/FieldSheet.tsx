import { View } from 'react-native';
import { Sheet, space, t } from '@ab/mobile-kit';
import { FieldForm } from '@/inbox/leads/crm/contacts/FieldsScreen/FieldForm';
import type { FieldSheetProps } from './FieldSheet.types';

/** A field renamed or given new choices on its own sheet; its refusal shows here. */
export function FieldSheet({ open, onClose, form }: FieldSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      testID="field-sheet"
      label={t.crm.contacts.phone.fieldsScreen.editTitle}
      title={t.crm.contacts.phone.fieldsScreen.editTitle}
      size="large"
      scroll
    >
      <View style={{ padding: space[4] }}>
        <FieldForm {...form} />
      </View>
    </Sheet>
  );
}
