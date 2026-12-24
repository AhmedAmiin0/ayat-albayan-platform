import { Modal, View } from 'react-native';
import { KeyboardFrame, shape, space, useTheme } from '@ab/mobile-kit';
import { Grip } from '@/teacher/report/v2/picker/Grip';
import { SheetHeader } from '@/teacher/report/v2/picker/SheetHeader';
import type { SheetFrameProps } from './SheetFrame.types';

/**
 * The pickers' tall bottom sheet: a grip, the title and cancel, then the picker's rows. It rides
 * the keyboard: Android draws edge to edge, so the window is not resized for a typed ayah.
 */
export function SheetFrame({ title, onCancel, children }: SheetFrameProps) {
  const { color } = useTheme();
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onCancel}>
      <KeyboardFrame
        inScreen={false}
        testID="picker-sheet-keyboard"
        style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: color.scrim }}
      >
        <View
          accessibilityViewIsModal
          accessibilityLabel={title}
          style={{
            height: '88%',
            gap: space[3],
            paddingHorizontal: space[4],
            paddingTop: space[2],
            paddingBottom: space[6],
            backgroundColor: color.page,
            borderTopLeftRadius: shape.radius.lg,
            borderTopRightRadius: shape.radius.lg,
          }}
        >
          <Grip />
          <SheetHeader title={title} onCancel={onCancel} />
          {children}
        </View>
      </KeyboardFrame>
    </Modal>
  );
}
