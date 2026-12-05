import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { space, useTheme } from '../../../theme';
import { FormLabel } from './FormLabel';

/**
 * An optional label, a required one (the star is drawn, not spoken) and an LTR label, in the
 * current scheme (flip the device to dark). A label has no motion and no target of its own.
 */
export function FormLabelShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[3], padding: space[4], backgroundColor: color.raised }}>
      <FormLabel>{t.reschedule.pickDay}</FormLabel>
      <FormLabel required>{t.booking.freeSlots}</FormLabel>
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <FormLabel>Day</FormLabel>
      </View>
    </View>
  );
}
