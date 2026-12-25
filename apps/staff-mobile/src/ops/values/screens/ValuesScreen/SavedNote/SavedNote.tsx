import { router } from 'expo-router';
import { View } from 'react-native';
import { Note, space, t } from '@ab/mobile-kit';
import { PillButton } from '@/core/ui/primitives/PillButton';
import { GIRLS_PAGE } from './saved-note.helpers';
import type { SavedNoteProps } from './SavedNote.types';

/** What was just saved, over the table, with the way to the girls when some still wait. */
export function SavedNote({ notice }: SavedNoteProps) {
  if (notice === null) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
      <View accessibilityLiveRegion="polite" style={{ flex: 1 }}>
        <Note>{notice.text}</Note>
      </View>
      {notice.leadsToGirls ? (
        <PillButton label={t.genderRule.showGirls} onPress={() => router.navigate(GIRLS_PAGE)} />
      ) : null}
    </View>
  );
}
