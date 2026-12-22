import { View } from 'react-native';
import { Sheet, space, t } from '@ab/mobile-kit';
import { TagForm } from '@/inbox/leads/crm/contacts/TagsScreen/TagForm';
import type { TagSheetProps } from './TagSheet.types';

/** A tag renamed or recoloured on its own sheet; its refusal shows here, where it was typed. */
export function TagSheet({ open, onClose, form }: TagSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      testID="tag-sheet"
      label={t.crm.contacts.phone.tagsScreen.editTitle}
      title={t.crm.contacts.phone.tagsScreen.editTitle}
      scroll
    >
      <View style={{ padding: space[4] }}>
        <TagForm {...form} />
      </View>
    </Sheet>
  );
}
