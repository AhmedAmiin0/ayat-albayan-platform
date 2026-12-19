import { render, screen } from '@testing-library/react-native';
import ar from '@ab/shared/i18n/ar.json';
import en from '@ab/shared/i18n/en.json';
import { callScreen } from '@ab/catalog';
import { LessonCallShowcase } from '../LessonCall.showcase';

test('the showcase: both boards, both languages, both directions, a long name and still rows', async () => {
  await render(<LessonCallShowcase />);
  const roots = screen.getAllByTestId('lesson-call');
  expect(roots).toHaveLength(5);
  expect(roots[0]).toHaveStyle({ direction: 'rtl', backgroundColor: callScreen.dark.ground });
  expect(roots[1]).toHaveStyle({ direction: 'rtl', backgroundColor: callScreen.light.ground });
  expect(roots[2]).toHaveStyle({ direction: 'ltr', backgroundColor: callScreen.dark.ground });
  expect(screen.getByText(ar.lessonCall.ringsYou.to_teacher)).toBeOnTheScreen();
  expect(screen.getByText(en.lessonCall.ringsYou.to_student)).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: /Abdur-Rahman/ })).toBeOnTheScreen();
  expect(screen.getByTestId('showcase-still-dark')).toBeOnTheScreen();
  expect(screen.getAllByRole('button', { name: ar.lessonCall.declineLabel })).toHaveLength(3);
  expect(screen.getAllByRole('button', { name: en.lessonCall.declineLabel })).toHaveLength(2);
});
