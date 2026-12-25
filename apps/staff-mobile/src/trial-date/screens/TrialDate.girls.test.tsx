import { screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { maryam } from '@/booking/testing/fixtures';
import { listsFor, omar, onlyWomen } from '@/booking/testing/girls';
import { renderWithQuery } from '@/test/query';
import { historyOf, STUDENT, trialRow } from '@/trial-date/testing/fixtures';
import { TrialDateScreen } from './TrialDateScreen';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ studentId: '44444444-4444-4444-8444-444444444444', name: 'ريم' }),
}));

const lists = listsFor(onlyWomen);

const man = { id: omar.id, name: omar.display_name_ar };
const history = historyOf([trialRow({ teacher: man })]);

beforeEach(() => mockApi.clear());

test('while her lists are on the way the man of her last trial is not suggested', async () => {
  mockApi.onRead(async ({ path }) =>
    path.includes('/trial-dates') ? history : new Promise(() => undefined),
  );
  await renderWithQuery(<TrialDateScreen />);
  expect(await screen.findByText(t.booking.pickTeacher)).toBeTruthy();
  expect(screen.queryByText(t.trialDate.lastTeacher)).toBeNull();
  const keep = t.booking.mobile.keepTeacher.replace('{teacher}', man.name);
  expect(screen.queryByRole('button', { name: keep })).toBeNull();
});

test('the man of her last trial is not kept for a new date: the page offers women (R-OPEN)', async () => {
  mockApi.onRead(async ({ path }) => (path.includes('/trial-dates') ? history : lists(path)));
  await renderWithQuery(<TrialDateScreen />);
  expect(await screen.findByText(t.genderRule.listNote)).toBeTruthy();
  await waitFor(() => expect(screen.queryByText(t.trialDate.lastTeacher)).toBeNull());
  expect(screen.getByText(maryam.display_name_ar)).toBeTruthy();
  const asked = mockApi.reads().map(({ path }) => path);
  expect(asked).toContain(`/booking/teachers?program=quran&studentId=${STUDENT}`);
});
