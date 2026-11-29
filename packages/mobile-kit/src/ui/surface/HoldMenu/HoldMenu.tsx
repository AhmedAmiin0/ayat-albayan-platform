import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { shape, useTheme } from '../../../theme';
import type { HoldMenuProps } from './HoldMenu.types';
import { useHoldMenu } from './use-hold-menu';

/**
 * A long-press menu: the held element stays in view over a dimmed backdrop, the reaction row
 * above it and compact rows under it. Closing needs no row: the backdrop, a swipe on it, back.
 */
export function HoldMenu(props: HoldMenuProps) {
  const { color } = useTheme();
  const { column, measure, animation, tick } = useHoldMenu(props);
  return (
    <Modal
      testID={`${props.testID}-modal`}
      visible={props.open}
      transparent
      statusBarTranslucent
      animationType={animation}
      onShow={tick}
      onRequestClose={props.onClose}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.common.close}
        onPress={props.onClose}
        onPressOut={props.onClose}
        style={[StyleSheet.absoluteFill, { backgroundColor: color.scrim }]}
      />
      <View style={column} pointerEvents="box-none" onLayout={measure}>
        {props.reactions}
        {props.preview}
        <View
          testID={props.testID}
          accessibilityRole="menu"
          accessibilityLabel={props.label}
          onAccessibilityEscape={props.onClose}
          style={{
            minWidth: 220,
            maxWidth: 320,
            paddingVertical: 4,
            borderRadius: shape.radius.lg,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: color.rule,
            backgroundColor: color.raised,
            overflow: 'hidden',
          }}
        >
          {props.children}
        </View>
      </View>
    </Modal>
  );
}
