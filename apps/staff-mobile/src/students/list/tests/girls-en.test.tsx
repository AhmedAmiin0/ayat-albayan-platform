import en from '@ab/shared/i18n/en.json';
import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { serveGirls, taughtByMan } from '@/students/list/testing/girls-server';
import { openStudents } from '@/students/list/testing/open-students';

jest.mock('react-native/Libraries/ReactNative/I18nManager', () => {
  const actual = jest.requireActual('react-native/Libraries/ReactNative/I18nManager').default;
  const getConstants = () => ({ ...actual.getConstants(), isRTL: false });
  return { __esModule: true, default: { ...actual, isRTL: false, getConstants } };
});
const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const W = en.genderRule;

test('in English: the line over the list and the row of a girl are filled in', async () => {
  expect(t).toEqual(en);
  serveGirls(mockApi, { girls: 2, waiting: [taughtByMan({ name: 'Maryam', man_name: 'Omar' })] });
  await openStudents();
  expect(await screen.findByText(W.withMan.replace('{n}', '2'))).toBeTruthy();
});

test('in English: her row names the teacher and the act names her', async () => {
  serveGirls(mockApi, { girls: 2, waiting: [taughtByMan({ name: 'Maryam', man_name: 'Omar' })] });
  await openStudents('/students?woman=needed');
  expect(await screen.findByText(W.hersNow.replace('{name}', 'Omar'))).toBeTruthy();
  const act = W.chooseWomanFor.replace('{name}', 'Maryam');
  expect(screen.getByRole('button', { name: act })).toHaveTextContent(W.chooseWoman);
  expect(screen.getByText(en.courseCard.left.few.replace('{n}', '5'))).toBeTruthy();
});
