import { Pressable, View } from 'react-native';
import { t, AppText, ErrorLine, FormLabel } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { SearchField } from '@/core/ui/form/SearchField';
import { recordText } from '@/users/shared/format';
import { ChosenLink } from './ChosenLink';
import type { LinkPickerProps } from './LinkPicker.types';
import { useLinkPicker } from './use-link-picker';

/** Picks the existing teacher / student / guardian (no login yet) by name or AB-nnnn code. */
export function LinkPicker(props: LinkPickerProps) {
  const s = useLinkPicker(props);
  if (props.value) {
    return (
      <ChosenLink
        value={props.value}
        locked={s.locked}
        onChange={props.onChange}
        box={s.box}
        text={s.text}
      />
    );
  }
  return (
    <View style={{ gap: 8 }}>
      <FormLabel required>{t.users.link.label}</FormLabel>
      <SearchField label={t.users.link.placeholder} onSearch={s.setQ} delayMs={250} />
      <Note>{t.users.link.hint}</Note>
      {props.error ? <ErrorLine message={props.error} /> : null}
      {s.searching ? <Note>{t.users.link.searching}</Note> : null}
      {s.empty ? <Note>{t.users.link.empty}</Note> : null}
      {s.items.map((c) => (
        <Pressable
          key={c.id}
          accessibilityRole="button"
          onPress={() => props.onChange(c)}
          style={s.itemStyle}
        >
          <AppText style={s.text}>{recordText(c)}</AppText>
        </Pressable>
      ))}
    </View>
  );
}
