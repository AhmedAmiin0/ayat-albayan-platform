import { Host, ModalBottomSheet, RNHostView } from '@expo/ui/jetpack-compose';
import { View } from 'react-native';
import { useTheme } from '../../../theme';
import { hostThemeOf } from '../../surface/ExpoHost';
import type { SheetProps } from './Sheet.types';
import { SheetBody } from './SheetBody';
import { useSheet } from './use-sheet';

/**
 * Android hosts the rows itself, in Material's sheet. That sheet is its own window, where only
 * an RNHostView dispatches touches to React Native and sizes its content, so the rows sit in one:
 * a root that carries the sheet's width and, for a content-fit sheet, an inner view that shrinks
 * under the root's cap (sheet-frame.ts).
 */
export function Sheet(props: SheetProps) {
  const theme = useTheme();
  const { title, sheet, mounted, frame } = useSheet(props);
  if (!mounted) return null;
  return (
    <Host {...hostThemeOf(theme)} style={frame.host} pointerEvents="none">
      <ModalBottomSheet
        ref={sheet}
        onDismissRequest={props.onClose}
        skipPartiallyExpanded={frame.skipHalf}
        containerColor={theme.color[props.surface ?? 'raised']}
        scrimColor={theme.color.scrim}
      >
        <RNHostView matchContents={frame.fit}>
          <View accessibilityLabel={props.label} testID={props.testID} style={frame.root}>
            {frame.inner ? (
              <View style={frame.inner}>
                <SheetBody {...props} scroll={frame.scroll} titleRef={title} />
              </View>
            ) : (
              <SheetBody {...props} scroll={frame.scroll} titleRef={title} />
            )}
          </View>
        </RNHostView>
      </ModalBottomSheet>
    </Host>
  );
}
