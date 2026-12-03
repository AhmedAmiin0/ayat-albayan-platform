import { Pressable, View } from 'react-native';
import { t, AppText, ErrorLine, FormLabel } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { SearchField } from '@/core/ui/form/SearchField';
import { recordText } from '@/users/shared/format';
import { ChosenLink } from './ChosenLink';
import type { LinkPickerProps } from './LinkPicker.types';
import { useLinkPicker } from './use-link-picker';

const L = t.users.link;

/** Picks the existing teacher / student / guardian (no login yet) by name or AB-nnnn code. */
export function LinkPicker(props: LinkPickerProps) {
  const s = useLinkPicker(props);
  const { value, onChange, error } = props;
  if (value) {
    return (
      <ChosenLink
        value={value}
        locked={props.locked ?? false}
        onChange={onChange}
        box={s.box}
        text={s.text}
      />
    );
  }
  return (
    <View style={{ gap: 8 }}>
      <FormLabel required>{L.label}</FormLabel>
      <SearchField label={L.placeholder} onSearch={s.setQ} delayMs={250} />
      <Note>{L.hint}</Note>
      {error ? <ErrorLine message={error} /> : null}
      {s.searching ? <Note>{L.searching}</Note> : null}
      {s.empty ? <Note>{L.empty}</Note> : null}
      {s.items.map((c) => (
        <Pressable
          key={c.id}
          accessibilityRole="button"
          onPress={() => onChange(c)}
          style={({ pressed }) => [
            s.box,
            { justifyContent: 'center', backgroundColor: s.pressedColor(pressed) },
          ]}
        >
          <AppText style={s.text}>{recordText(c)}</AppText>
        </Pressable>
      ))}
    </View>
  );
}
