import { useState } from 'react';
import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { space } from '../../../theme';
import { Button } from '../../primitives/Button';
import { MenuSheet } from './MenuSheet';

const A = t.studentChannel.actions;
const DIRS = ['rtl', 'ltr'] as const;

/**
 * The message menu in the app direction and in LTR, each opened from a kit Button of at least
 * 44 pt; a row or the scrim closes it. The theme picks light or dark; it only fades, so Reduce
 * Motion needs no variant.
 */
export function MenuSheetShowcase() {
  const [open, setOpen] = useState<string | null>(null);
  const close = () => setOpen(null);
  return (
    <View style={{ gap: space[2], padding: space[4] }}>
      {DIRS.map((dir) => (
        <View key={dir} testID={`showcase-${dir}-frame`} style={{ direction: dir }}>
          <Button variant="secondary" label={`${A.menu} ${dir}`} onPress={() => setOpen(dir)} />
          <MenuSheet open={open === dir} label={A.menu} testID={`showcase-${dir}`} onClose={close}>
            <Button variant="secondary" label={A.edit} onPress={close} />
            <Button variant="danger" label={A.deleteForAll} onPress={close} />
          </MenuSheet>
        </View>
      ))}
    </View>
  );
}
