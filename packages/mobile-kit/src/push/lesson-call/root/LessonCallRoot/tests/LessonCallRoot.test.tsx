import { render } from '@testing-library/react-native';
import { AppRegistry } from 'react-native';
import { LessonCall } from '../../../../../ui/call/LessonCall';
import { lessonCallPort } from '../../../lesson-call.registry';
import { LessonCallRoot, registerLessonCallRoot } from '../..';

// The real provider waits for native insets that jest never sends.
jest.mock('react-native-safe-area-context', () =>
  jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
jest.mock('../../../../../ui/call/LessonCall', () => ({ LessonCall: jest.fn(() => null) }));
const mockFonts = jest.fn((): [boolean, Error | null] => [true, null]);
jest.mock('expo-font', () => ({ useFonts: () => mockFonts() }));
jest.mock('../../../lesson-call.registry', () => {
  const port = { answer: jest.fn(), decline: jest.fn() };
  return { lessonCallPort: () => port };
});

const launch = {
  callerName: 'أ. مريم',
  direction: 'to_teacher',
  startsAt: '2026-12-18T10:00:00.000Z',
  lessonLabel: 'حفظ',
  ringSeconds: '45',
  scheme: 'dark',
  locale: 'en',
  timeZone: 'Africa/Cairo',
  rootTag: 11,
};
const shown = () => jest.mocked(LessonCall).mock.calls.at(-1)?.[0];

beforeEach(() => jest.clearAllMocks());

test('renders the kit call screen from the activity’s launch props', async () => {
  await render(<LessonCallRoot {...launch} />);
  expect(shown()).toMatchObject({
    callerName: 'أ. مريم',
    direction: 'to_teacher',
    ringSeconds: 45,
    scheme: 'dark',
    locale: 'en',
    timeZone: 'Africa/Cairo',
  });
});

test('answer and decline act on the native call activity', async () => {
  await render(<LessonCallRoot {...launch} />);
  shown()?.onAnswer();
  expect(lessonCallPort().answer).toHaveBeenCalled();
  shown()?.onDecline();
  expect(lessonCallPort().decline).toHaveBeenCalled();
});

test('bad or missing launch props render nothing (and decline nothing)', async () => {
  const bad = [{}, { ...launch, scheme: 'sepia' }, { ...launch, timeZone: 'Mars/Base' }];
  for (const props of bad) {
    const view = await render(<LessonCallRoot {...props} />);
    expect(view.toJSON()).toBeNull();
  }
  expect(LessonCall).not.toHaveBeenCalled();
});

test('waits for the app fonts (a killed app loaded none); a font error still shows the call', async () => {
  mockFonts.mockReturnValueOnce([false, null]);
  const view = await render(<LessonCallRoot {...launch} />);
  expect(view.toJSON()).toBeNull();
  expect(LessonCall).not.toHaveBeenCalled();
  mockFonts.mockReturnValueOnce([false, new Error('font')]);
  await render(<LessonCallRoot {...launch} />);
  expect(LessonCall).toHaveBeenCalled();
});

test('registers only the call screen as the activity’s component, never the app', () => {
  const spy = jest.spyOn(AppRegistry, 'registerComponent').mockReturnValue('LessonCall');
  registerLessonCallRoot();
  expect(spy).toHaveBeenCalledWith('LessonCall', expect.any(Function));
  expect(spy.mock.calls[0]?.[1]()).toBe(LessonCallRoot);
});
