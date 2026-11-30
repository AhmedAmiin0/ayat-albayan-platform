import { BottomSheet } from '@expo/ui';
import { View } from 'react-native';
import { space, useTheme } from '../../../theme';
import type { SheetProps } from './Sheet.types';
import { SheetBody } from './SheetBody';
import { useSheet } from './use-sheet';

/**
 * The one bottom sheet of the apps: the native sheet (@expo/ui), closed by a drag down, the scrim,
 * Android's back or the content's own action; the owner holds `open`. iOS draws it through the
 * universal sheet; Android hosts the rows itself (Sheet.android.tsx).
 */
export function Sheet(props: SheetProps) {
  const { color } = useTheme();
  const { title, padding, snapPoints } = useSheet(props);
  return (
    <BottomSheet
      isPresented={props.open}
      onDismiss={props.onClose}
      snapPoints={snapPoints}
      containerColor={color[props.surface ?? 'raised']}
      scrimColor={color.scrim}
      contentPadding={padding}
      testID={props.testID}
    >
      <View accessibilityLabel={props.label} style={{ gap: space[3] }}>
        <SheetBody {...props} titleRef={title} />
      </View>
    </BottomSheet>
  );
}
