import { Animated, Modal, Pressable, StyleSheet, View } from 'react-native';
import { shape, useTheme, KeyboardFrame } from '@ab/mobile-kit';
import type { ReplySheetFrameProps } from './ReplySheetFrame.types';
import { useReplySheetFrame } from './use-reply-sheet-frame';

/** Reduce Motion skips the slide; it rides the keyboard and never grows past the room above it. */
export function ReplySheetFrame(props: ReplySheetFrameProps) {
  const { color } = useTheme();
  const { y, pan, look, animation, sheetHeight, onClose, children, layout } =
    useReplySheetFrame(props);
  return (
    <Modal visible transparent animationType={animation} onRequestClose={onClose}>
      <KeyboardFrame inScreen={false} testID={`${look.testID}-keyboard`} style={layout.frame}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={look.close}
          onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: color.scrim }]}
        />
        <Animated.View
          testID={look.testID}
          style={{
            height: sheetHeight,
            maxHeight: '100%',
            borderTopLeftRadius: layout.corner,
            borderTopRightRadius: layout.corner,
            backgroundColor: color.raised,
            transform: [{ translateY: y }],
          }}
        >
          <View {...pan.panHandlers} style={layout.grip}>
            <View
              style={{
                width: 36,
                height: 5,
                borderRadius: shape.radius.pill,
                backgroundColor: color.ruleInput,
              }}
            />
          </View>
          {children}
        </Animated.View>
      </KeyboardFrame>
    </Modal>
  );
}
