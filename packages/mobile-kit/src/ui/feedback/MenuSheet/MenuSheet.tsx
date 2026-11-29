import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { shape, space, useTheme } from '../../../theme';
import { KeyboardFrame } from '../../layout/KeyboardFrame';
import type { MenuSheetProps } from './MenuSheet.types';

/** A tap outside closes it; screen readers get a cancel after the rows; it rides the keyboard. */
export function MenuSheet({ open, label, testID, onClose, children }: MenuSheetProps) {
  const { color } = useTheme();
  return (
    <Modal
      testID={`${testID}-modal`}
      visible={open}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardFrame
        inScreen={false}
        testID={`${testID}-keyboard`}
        style={{ flex: 1, justifyContent: 'flex-end' }}
      >
        {/*
          A sibling so a screen reader reaches each row, not one cancel over the sheet; the modal
          body hides it from VoiceOver, whose escape gesture closes the sheet instead.
        */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.common.cancel}
          onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: color.scrim }]}
        />
        <View
          testID={testID}
          accessibilityLabel={label}
          accessibilityViewIsModal
          onAccessibilityEscape={onClose}
          style={{
            gap: space[2],
            padding: space[4],
            paddingBottom: space[6],
            borderTopStartRadius: shape.radius.lg,
            borderTopEndRadius: shape.radius.lg,
            backgroundColor: color.raised,
          }}
        >
          {children}
        </View>
      </KeyboardFrame>
    </Modal>
  );
}
