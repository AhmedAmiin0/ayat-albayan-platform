import { Modal } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { KeyboardScroll } from '../../../layout/KeyboardScroll';
import { Screen } from '../../../layout/Screen';
import { ScreenHeader } from '../../../layout/ScreenHeader';
import { Button } from '../../../primitives/Button';
import type { RescheduleFrameProps } from './RescheduleFrame.types';

/**
 * A page sheet around a move form (the admin's, sales' one-lesson form, the family's request),
 * over whichever screen opened it, so that screen and its tab stay underneath. The reason field
 * and its Save button scroll above the keyboard.
 */
export function RescheduleFrame({ open, onClose, title, children }: RescheduleFrameProps) {
  return (
    <Modal
      visible={open}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <Screen sheet>
        <ScreenHeader
          size="h2"
          title={title ?? t.lessons.rescheduleTitle}
          trailing={<Button variant="ghost" label={t.common.close} onPress={onClose} />}
        />
        <KeyboardScroll
          testID="reschedule-scroll"
          style={{ flex: 1, marginHorizontal: -16 }}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
        >
          {children}
        </KeyboardScroll>
      </Screen>
    </Modal>
  );
}
