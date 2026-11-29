import { Host, ModalBottomSheet, RNHostView } from '@expo/ui/jetpack-compose';
import { View } from 'react-native';
import { useTheme } from '../../../theme';
import type { SheetProps } from './Sheet.types';
import { SheetBody } from './SheetBody';
import { useSheet } from './use-sheet';

/**
 * Android hosts the rows itself, in Material's sheet. That sheet is its own window, where only
 * an RNHostView dispatches touches and sizes React Native content: handed to the universal
 * sheet, the rows took no tap, kept their own width and opened at half height.
 */
export function Sheet(props: SheetProps) {
  const { color } = useTheme();
  const { title, sheet, mounted, frame } = useSheet(props);
  if (!mounted) return null;
  return (
    <Host style={frame.host} pointerEvents="none">
      <ModalBottomSheet
        ref={sheet}
        onDismissRequest={props.onClose}
        skipPartiallyExpanded={frame.skipHalf}
        containerColor={color[props.surface ?? 'raised']}
        scrimColor={color.scrim}
      >
        <RNHostView matchContents={frame.fit}>
          <View accessibilityLabel={props.label} testID={props.testID} style={frame.root}>
            <SheetBody {...props} titleRef={title} />
          </View>
        </RNHostView>
      </ModalBottomSheet>
    </Host>
  );
}
