import { render, screen } from '@testing-library/react-native';
import ar from '@ab/shared/i18n/ar.json';
import en from '@ab/shared/i18n/en.json';
import { LessonCall } from '../LessonCall';
import { aLessonCall } from './lesson-call.fixture';

test('the caller name is the screen title, with the academy and live lines', async () => {
  await render(<LessonCall {...aLessonCall()} />);
  expect(screen.getByRole('header', { name: 'محمد' })).toBeOnTheScreen();
  expect(screen.getByText(ar.lessonCall.academy)).toBeOnTheScreen();
  expect(screen.getByText(ar.lessonCall.live)).toBeOnTheScreen();
});

test.each([
  ['to_student', ar.lessonCall.ringsYou.to_student],
  ['to_teacher', ar.lessonCall.ringsYou.to_teacher],
] as const)('%s: its own subtitle', async (direction, line) => {
  await render(<LessonCall {...aLessonCall({ direction })} />);
  expect(screen.getByText(line)).toBeOnTheScreen();
});

test('the chip reads the start in the given zone, with the lesson type', async () => {
  await render(<LessonCall {...aLessonCall({ timeZone: 'Asia/Riyadh' })} />);
  expect(screen.getByText(/^حلقة (7:00 م|19:00) · حفظ جديد$/)).toBeOnTheScreen();
  await render(<LessonCall {...aLessonCall({ timeZone: 'Africa/Cairo' })} />);
  expect(screen.getByText(/^حلقة (6:00 م|18:00) · حفظ جديد$/)).toBeOnTheScreen();
});

test('English: the chip and the footnote in English', async () => {
  const props = aLessonCall({ locale: 'en', lessonLabel: 'Revision', ringSeconds: 45 });
  await render(<LessonCall {...props} />);
  expect(screen.getByText(/^Lesson (7:00 PM|19:00) · Revision$/)).toBeOnTheScreen();
  expect(screen.getByText(en.lessonCall.footnote.replace('{seconds}', '45'))).toBeOnTheScreen();
});

test('the footnote shows the ring seconds', async () => {
  await render(<LessonCall {...aLessonCall({ ringSeconds: 30 })} />);
  expect(screen.getByText(ar.lessonCall.footnote.replace('{seconds}', '30'))).toBeOnTheScreen();
});

test('no picture of a person: the avatar is the first letter, hidden from readers', async () => {
  await render(<LessonCall {...aLessonCall({ callerName: '  عبد الرحمن' })} />);
  const avatar = screen.getByTestId('call-avatar', { includeHiddenElements: true });
  expect(avatar).toHaveTextContent('ع');
  expect(screen.queryByRole('image')).toBeNull();
});

test('a long name wraps instead of being cut', async () => {
  const callerName = 'عبد الرحمن بن محمد بن عبد الله آل عبد اللطيف';
  await render(<LessonCall {...aLessonCall({ callerName })} />);
  const title = screen.getByRole('header', { name: callerName });
  expect(title.props.numberOfLines).toBeUndefined();
});
