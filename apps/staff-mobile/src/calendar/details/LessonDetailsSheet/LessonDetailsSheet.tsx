import { Modal } from 'react-native';
import { t, Button, Screen, ScreenHeader, KeyboardScroll } from '@ab/mobile-kit';
import type { DetailsLesson } from '@/calendar/details/details-text';
import { DetailsBody } from './DetailsBody';
import type { LessonDetailsSheetProps } from './LessonDetailsSheet.types';

/** A page sheet so the list stays put; a tap that navigates closes the sheet first. */
export function LessonDetailsSheet<L extends DetailsLesson>(props: LessonDetailsSheetProps<L>) {
  const { lesson, role, onClose, sheets, readOnly = role === 'sales', ...rest } = props;
  const title = lesson ? lesson.students.map((s) => s.name).join(t.common.listSeparator) : '';
  return (
    <>
      <Modal
        visible={lesson !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={onClose}
      >
        <Screen sheet>
          <ScreenHeader
            size="h2"
            title={title || t.lessons.details}
            subtitle={title ? t.lessons.details : undefined}
            trailing={<Button variant="ghost" label={t.common.close} onPress={onClose} />}
          />
          <KeyboardScroll
            style={{ flex: 1, marginHorizontal: -16 }}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32, gap: 10 }}
            // Cancel opens its reason field in the sheet: it scrolls above the keyboard, taps land.
          >
            {lesson ? (
              <DetailsBody
                {...rest}
                lesson={lesson}
                role={role}
                onClose={onClose}
                readOnly={readOnly}
              />
            ) : null}
          </KeyboardScroll>
        </Screen>
        {lesson ? sheets : null}
      </Modal>
      {lesson ? null : sheets}
    </>
  );
}
