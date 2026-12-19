import { View } from 'react-native';
import { Button, Sheet, space, t } from '@ab/mobile-kit';
import type { MentionSheetProps } from './MentionSheet.types';

/** A colleague to mention in the note: each one gets a bell, no push. */
export function MentionSheet({ open, people, onPick, onClose }: MentionSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      testID="crm-mention"
      label={t.crm.inbox.screen.mention}
      title={t.crm.inbox.screen.mention}
    >
      <View style={{ gap: space[2], padding: space[4] }}>
        {people.map((person) => (
          <Button
            key={person.id}
            label={person.name}
            variant="secondary"
            onPress={() => onPick(person)}
          />
        ))}
      </View>
    </Sheet>
  );
}
