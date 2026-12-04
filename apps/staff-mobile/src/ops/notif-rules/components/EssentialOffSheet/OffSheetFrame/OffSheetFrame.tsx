import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { shape, useTheme } from '@ab/mobile-kit';
import type { OffSheetFrameProps } from './OffSheetFrame.types';

/** A bottom sheet over a scrim that closes it; accessibilityViewIsModal is iOS-only. */
export function OffSheetFrame({ onClose, children }: OffSheetFrameProps) {
  const { color } = useTheme();
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          testID="essential-sheet-scrim"
          accessible={false}
          importantForAccessibility="no"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: color.scrim }]}
        />
        <View
          testID="essential-sheet"
          accessibilityViewIsModal
          style={{
            maxHeight: '90%',
            borderTopStartRadius: shape.radius.lg,
            borderTopEndRadius: shape.radius.lg,
            backgroundColor: color.raised,
          }}
        >
          {children}
        </View>
      </View>
    </Modal>
  );
}
