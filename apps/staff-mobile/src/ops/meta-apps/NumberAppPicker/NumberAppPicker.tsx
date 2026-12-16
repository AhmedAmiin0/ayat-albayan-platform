import { View } from 'react-native';
import { t, ErrorLine, FilterPills, FormLabel, Note, space } from '@ab/mobile-kit';
import type { NumberAppPickerProps } from './NumberAppPicker.types';
import { useNumberAppPicker } from './use-number-app-picker';

/** docs/71 part 1: which saved Facebook settings a number reads; «بدون» keeps its own. */
export function NumberAppPicker(props: NumberAppPickerProps) {
  const picker = useNumberAppPicker(props);
  if (!picker.shown) return null;
  if (!picker.canManage) return <Note>{picker.line}</Note>;
  return (
    <View style={{ gap: space[1], alignSelf: 'stretch' }}>
      <FormLabel>{t.metaApps.picker.label}</FormLabel>
      <FilterPills
        role="radiogroup"
        wrap
        accessibilityLabel={t.metaApps.picker.label}
        items={picker.items}
        value={picker.value}
        onChange={picker.choose}
      />
      {picker.error ? <ErrorLine message={picker.error} /> : null}
    </View>
  );
}
