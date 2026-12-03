import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { shape, useTheme, KeyboardScroll } from '@ab/mobile-kit';
import { ValueSheetBody } from '@/ops/values/sheet/ValueSheetBody';
import { Describing } from './Describing';
import type { ValueSheetProps } from './ValueSheet.types';
import { useValueSheet } from './use-value-sheet';

/** Unsaved edits always ask first; the scrim is hidden from readers so controls stay separate. */
export function ValueSheet(props: ValueSheetProps) {
  const { color } = useTheme();
  const { sheet, description, describing, setDescribing, back, described } = useValueSheet(props);
  return (
    <Modal visible transparent animationType="slide" onRequestClose={back}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          testID="value-sheet-scrim"
          accessible={false}
          importantForAccessibility="no"
          onPress={back}
          style={[StyleSheet.absoluteFill, { backgroundColor: color.scrim }]}
        />
        <View
          testID="value-sheet"
          accessibilityViewIsModal
          style={{
            maxHeight: '90%',
            borderTopLeftRadius: shape.radius.lg,
            borderTopRightRadius: shape.radius.lg,
            backgroundColor: color.raised,
          }}
        >
          <KeyboardScroll contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
            {describing ? (
              <Describing
                valueKey={props.valueKey}
                description={description}
                onDone={described}
                onCancel={() => setDescribing(false)}
              />
            ) : (
              <ValueSheetBody
                sheet={sheet}
                description={description}
                valueKey={props.valueKey}
                saved={props.saved}
                canWrite={props.canWrite}
                meta={props.meta}
                onDescribe={() => setDescribing(true)}
              />
            )}
          </KeyboardScroll>
        </View>
      </View>
    </Modal>
  );
}
