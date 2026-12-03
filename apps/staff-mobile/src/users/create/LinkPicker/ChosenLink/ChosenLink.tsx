import { View } from 'react-native';
import { t, AppText, Button, FormLabel } from '@ab/mobile-kit';
import { recordText } from '@/users/shared/format';
import type { ChosenLinkProps } from './ChosenLink.types';

/** The picked record; `locked` hides the change button. */
export function ChosenLink({ value, locked, onChange, box, text }: ChosenLinkProps) {
  return (
    <View style={{ gap: 6 }}>
      <FormLabel>{t.users.link.chosen}</FormLabel>
      <View
        style={[
          box,
          { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
        ]}
      >
        <AppText style={[text, { flexShrink: 1 }]}>{recordText(value)}</AppText>
        {!locked ? (
          <Button variant="ghost" label={t.users.link.change} onPress={() => onChange(null)} />
        ) : null}
      </View>
    </View>
  );
}
