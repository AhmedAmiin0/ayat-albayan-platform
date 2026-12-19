import { render, screen } from '@testing-library/react-native';
import ar from '@ab/shared/i18n/ar.json';
import { callScreen } from '@ab/catalog';
import { LessonCall } from '../LessonCall';
import { aLessonCall } from './lesson-call.fixture';

const hidden = { includeHiddenElements: true };

test.each(['dark', 'light'] as const)('%s: the screen takes its own tokens', async (scheme) => {
  const c = callScreen[scheme];
  await render(<LessonCall {...aLessonCall({ scheme })} />);
  expect(screen.getByTestId('lesson-call')).toHaveStyle({ backgroundColor: c.ground });
  expect(screen.getByRole('header')).toHaveStyle({ color: c.title });
  expect(screen.getByTestId('join-knob-press')).toHaveStyle({ backgroundColor: c.knob });
  expect(screen.getByRole('button', { name: ar.lessonCall.declineLabel })).toHaveStyle({
    backgroundColor: c.declineFill,
    borderColor: c.declineEdge,
  });
  expect(screen.getByTestId('call-avatar', hidden)).toHaveStyle({
    backgroundColor: c.avatarFill,
    borderColor: c.avatarRing,
  });
});

test('dark and light are told apart: green ground and gold knob, mint ground and green knob', () => {
  expect([callScreen.dark.ground, callScreen.dark.knob]).toEqual(['#064e3b', '#e4c97e']);
  expect([callScreen.light.ground, callScreen.light.knob]).toEqual(['#f3f7f5', '#047857']);
});

test.each([
  ['ar', 'rtl'],
  ['en', 'ltr'],
] as const)(
  '%s: the root runs %s, from the locale (never the app-wide flag)',
  async (locale, d) => {
    await render(<LessonCall {...aLessonCall({ locale })} />);
    expect(screen.getByTestId('lesson-call')).toHaveStyle({ direction: d });
  },
);

test('the drawings are hidden from screen readers', async () => {
  await render(<LessonCall {...aLessonCall()} />);
  for (const id of ['call-backdrop', 'call-arcade', 'mihrab-arch', 'call-lantern', 'call-avatar']) {
    expect(screen.getByTestId(id, hidden)).toHaveProp(
      'importantForAccessibility',
      'no-hide-descendants',
    );
  }
});

test('only Islamic shapes: an arcade of arches, and no star, rosette or sparkle', async () => {
  await render(<LessonCall {...aLessonCall()} />);
  expect(screen.getByTestId('call-arcade', hidden)).toBeTruthy();
  for (const id of ['call-rosette', 'call-star-band']) {
    expect(screen.queryByTestId(id, hidden)).toBeNull();
  }
  expect(screen.queryAllByTestId(/^call-sparkle-/, hidden)).toHaveLength(0);
});
