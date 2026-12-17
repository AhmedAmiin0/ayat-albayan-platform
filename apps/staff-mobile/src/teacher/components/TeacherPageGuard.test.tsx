import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import { pathKey, t } from '@ab/mobile-kit';
import { renderWithQuery, teacherPagesClient } from '@/test/query';
import { guardedTeacherRoute, TeacherPageGuard } from './TeacherPageGuard';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
const mockRedirect = jest.fn();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  Redirect: (props: { href: string }) => {
    mockRedirect(props.href);
    return null;
  },
}));

const Page = () => <Text>the page</Text>;
const Earnings = guardedTeacherRoute('earnings', Page);

beforeEach(() => {
  mockApi.reset('read');
  mockRedirect.mockReset();
});

test('waits for GET /settings/public: a spinner, no page, no redirect', async () => {
  mockApi.onRead(() => new Promise(() => undefined));
  await renderWithQuery(<Earnings />);
  expect(screen.getByLabelText(t.common.loading)).toBeTruthy();
  expect(screen.queryByText('the page')).toBeNull();
  expect(mockRedirect).not.toHaveBeenCalled();
});

test('a fetched answer with the switch off goes to «اليوم»', async () => {
  mockApi.onRead(() => ({ ...PUBLIC_SETTING_DEFAULTS, custom: {} }));
  await renderWithQuery(<Earnings />);
  await waitFor(() => expect(mockRedirect).toHaveBeenCalledWith('/teacher/today'));
  expect(screen.queryByText('the page')).toBeNull();
});

test('a fetched answer with the switch on shows the screen', async () => {
  const config = { ...PUBLIC_SETTING_DEFAULTS, custom: {}, teacher_earnings_enabled: true };
  mockApi.onRead(() => config);
  await renderWithQuery(<Earnings />);
  expect(await screen.findByText('the page')).toBeTruthy();
  expect(mockRedirect).not.toHaveBeenCalled();
});

test('settings that cannot be read: an error with retry, never a silent redirect', async () => {
  mockApi.onRead(() => Promise.reject(new TypeError('Network request failed')));
  await renderWithQuery(<Earnings />);
  expect(await screen.findByText(t.common.error)).toBeTruthy();
  expect(mockRedirect).not.toHaveBeenCalled();
});

const meetingsAs = async (permissions: string[]) => {
  const client = teacherPagesClient(false);
  client.setQueryData(pathKey('/auth/me'), { role: 'teacher', permissions });
  await renderWithQuery(
    <TeacherPageGuard gate="meetings">
      <Page />
    </TeacherPageGuard>,
    client,
  );
};

test('the meetings routes open with meetings.instant or meetings.write, every switch off', async () => {
  await meetingsAs(['meetings.instant']);
  expect(screen.getByText('the page')).toBeTruthy();
});

test('without either key the meetings routes land on today', async () => {
  await meetingsAs(['inbox.read']);
  expect(screen.queryByText('the page')).toBeNull();
  expect(mockRedirect).toHaveBeenCalledWith('/teacher/today');
});
