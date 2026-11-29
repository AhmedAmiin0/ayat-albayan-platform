import { Animated, Modal, Pressable, StyleSheet, View } from 'react-native';
import { shape, useTheme, KeyboardFrame } from '@ab/mobile-kit';
import type { ReplySheetFrameProps } from './ReplySheetFrame.types';
import { useReplySheetFrame } from './use-reply-sheet-frame';

const frame = { flex: 1, justifyContent: 'flex-end' } as const;
const grip = { alignItems: 'center', paddingTop: 10, paddingBottom: 14 } as const;
const corner = shape.radius.lg + 4;

/** Reduce Motion skips the slide; it rides the keyboard and never grows past the room above it. */
export function ReplySheetFrame(props: ReplySheetFrameProps) {
  const { color } = useTheme();
  const { y, pan, look, animation, sheetHeight } = useReplySheetFrame(props);
  const { onClose, children } = props;
  return (
    <Modal visible transparent animationType={animation} onRequestClose={onClose}>
      <KeyboardFrame inScreen={false} testID={`${look.testID}-keyboard`} style={frame}>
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
            borderTopLeftRadius: corner,
            borderTopRightRadius: corner,
            backgroundColor: color.raised,
            transform: [{ translateY: y }],
          }}
        >
          <View {...pan.panHandlers} style={grip}>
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
