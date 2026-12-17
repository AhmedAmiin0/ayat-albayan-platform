import { View } from 'react-native';
import { Note, space, t, WarnLine } from '@ab/mobile-kit';
import type { ChangeListProps } from './ChangeList.types';

/** Every price the publish changes, old → new; a move over 30 % is flagged as a likely typo. */
export function ChangeList({ changes }: ChangeListProps) {
  return (
    <View style={{ gap: space[1] }}>
      <Note>{t.mobilePriceLists.changesTitle}</Note>
      {changes.lines.map((line) => (
        <Note key={line}>{line}</Note>
      ))}
      {changes.big ? <WarnLine message={t.mobilePriceLists.bigChange} /> : null}
    </View>
  );
}
