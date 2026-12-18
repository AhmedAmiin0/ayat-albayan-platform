import type { ThreadLesson } from '@ab/shared';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { TemplateForm } from './TemplateForm';
import { meetReminder } from '@/inbox/shared/thread-fixtures';

// A lesson held in our classroom takes no Meet code: the send refuses one for it.

const LESSON: ThreadLesson = {
  id: 'l1',
  starts_at: '2026-10-04T14:00:00Z',
  meeting_link: null,
  student_names: ['سهيلة'],
  tz: 'Asia/Riyadh',
};
const form = (lesson: ThreadLesson, onSend: jest.Mock) =>
  render(
    <TemplateForm template={meetReminder} lessons={[lesson]} onBack={jest.fn()} onSend={onSend} />,
  );
const codeField = () => screen.queryByLabelText(t.inbox.composer.button);
const sendButton = () => screen.getByRole('button', { name: t.inbox.composer.send });

test('a lesson in our classroom: the Meet code field goes, and the send needs none', async () => {
  const onSend = jest.fn();
  await form({ ...LESSON, platform: true }, onSend);
  expect(codeField()).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio'));
  expect(codeField()).toBeNull();
  await fireEvent.press(sendButton());
  const sent = { kind: 'template', key: 'lesson_reminder_meet', lessonId: 'l1' };
  expect(onSend).toHaveBeenCalledWith(expect.objectContaining(sent));
});

test('a lesson held elsewhere keeps the Meet code field, and an empty one blocks the send', async () => {
  const onSend = jest.fn();
  await form(LESSON, onSend);
  await fireEvent.press(screen.getByRole('radio'));
  expect(codeField()).toBeTruthy();
  await fireEvent.press(sendButton());
  expect(onSend).not.toHaveBeenCalled();
  expect(screen.getByText(t.common.required)).toBeTruthy();
});
