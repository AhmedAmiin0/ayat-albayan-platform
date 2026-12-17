import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { CommunicationsScreen } from './CommunicationsScreen';
import { overviewAnswer } from '@/ops/comms/comms-fixtures';
import { readOnlyNoteText } from './ReadOnlySettings';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((p: string) => mockApiFetch(p)));
mockApi.onWrite(bySend((m: string, p: string, b: unknown) => mockApiSend(m, p, b)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
}));

/** The web note, with what else is managed on the web folded into it. */
const WEB_NOTE = readOnlyNoteText(t.communicationsHub.webOnly);

beforeEach(() => {
  jest.clearAllMocks();
  mockApiFetch.mockImplementation(overviewAnswer);
});

test('«التواصل» opens on the overview: the send state is read-only, with the web note; nothing is sent', async () => {
  await renderWithQuery(<CommunicationsScreen />);
  expect(screen.getByRole('header', { name: t.settingsPages.communications })).toBeTruthy();
  expect(await screen.findByText(t.mobileAdmin.settings.messagingEnabled)).toBeTruthy();
  expect(screen.getByText(WEB_NOTE)).toBeTruthy();
  expect(screen.queryByLabelText(t.mobileAdmin.settings.messagingEnabled)).toBeNull();
  expect(screen.queryAllByRole('switch')).toHaveLength(0);
  expect(mockApiSend).not.toHaveBeenCalled();
});

const tab = (name: string) => screen.getByRole('tab', { name });

test('«التواصل» is five tabs, one shown at a time', async () => {
  await renderWithQuery(<CommunicationsScreen />);
  const tabs = t.settingsPages.communicationsTabs;
  expect(tab(tabs.overview).props.accessibilityState).toEqual({ selected: true });
  expect(screen.getAllByRole('tab').map((el) => el.props.accessibilityState)).toEqual([
    { selected: true },
    { selected: false },
    { selected: false },
    { selected: false },
    { selected: false },
  ]);
  expect(await screen.findByText(WEB_NOTE)).toBeTruthy();
  expect(screen.queryByText(t.notificationCatalogue.entries.report_ready.name)).toBeNull();
  await fireEvent.press(tab(t.settingsValues.groups.notifications));
  expect(tab(t.settingsValues.groups.notifications).props.accessibilityState).toEqual({
    selected: true,
  });
  expect(await screen.findByText(t.notificationCatalogue.entries.report_ready.name)).toBeTruthy();
  expect(screen.queryByText(WEB_NOTE)).toBeNull();
  await fireEvent.press(tab(tabs.numbers));
  expect(screen.queryByText(t.notificationCatalogue.entries.report_ready.name)).toBeNull();
  expect(tab(tabs.numbers).props.accessibilityState).toEqual({ selected: true });
  expect(await screen.findByRole('header', { name: t.numbers.title })).toBeTruthy();
  await fireEvent.press(tab(t.metaApps.tabs.apps));
  expect(tab(t.metaApps.tabs.apps).props.accessibilityState).toEqual({ selected: true });
  expect(screen.queryByRole('header', { name: t.numbers.title })).toBeNull();
  expect(await screen.findByText(t.metaApps.empty)).toBeTruthy();
});

test('the API down with nothing cached: error with retry', async () => {
  mockApiFetch.mockRejectedValue(new Error('offline'));
  await renderWithQuery(<CommunicationsScreen />);
  expect((await screen.findAllByRole('button', { name: t.mobile.retry })).length).toBeGreaterThan(
    0,
  );
});

const audiencePill = (label: string) => screen.findByRole('tab', { name: new RegExp(`^${label}`) });

test('a «ماذا يُرسل الآن» row opens «الإشعارات» on that audience; the tab pill opens it on ولي الأمر', async () => {
  await renderWithQuery(<CommunicationsScreen />);
  const audience = t.notificationCatalogue.audience;
  const teacher = t.communicationsHub.openAudience.replace('{audience}', audience.teacher);
  await fireEvent.press(await screen.findByRole('button', { name: new RegExp(`^${teacher}`) }));
  expect(tab(t.settingsValues.groups.notifications).props.accessibilityState).toEqual({
    selected: true,
  });
  expect((await audiencePill(audience.teacher)).props.accessibilityState).toEqual({
    selected: true,
  });
  expect((await audiencePill(audience.guardian)).props.accessibilityState).toEqual({
    selected: false,
  });
  await fireEvent.press(tab(t.settingsPages.communicationsTabs.overview));
  await fireEvent.press(tab(t.settingsValues.groups.notifications));
  expect((await audiencePill(audience.guardian)).props.accessibilityState).toEqual({
    selected: true,
  });
});

test('«افتح «الأرقام»» on the overview switches to the numbers tab', async () => {
  await renderWithQuery(<CommunicationsScreen />);
  await fireEvent.press(
    await screen.findByRole('button', { name: t.communicationsHub.numbersOpen }),
  );
  expect(tab(t.settingsPages.communicationsTabs.numbers).props.accessibilityState).toEqual({
    selected: true,
  });
  expect(await screen.findByRole('header', { name: t.numbers.title })).toBeTruthy();
});

test('«محادثات المعلمين» shows the teacher chat mode from GET /admin/teacher-chat', async () => {
  mockApiFetch.mockImplementation(async (p: string) =>
    p === '/admin/teacher-chat'
      ? { mode: 'app', number_id: null, ref_ready: true, numbers: [] }
      : overviewAnswer(p),
  );
  await renderWithQuery(<CommunicationsScreen />);
  await fireEvent.press(tab(t.settingsValues.groups.teacherChat));
  const app = await screen.findByRole('radio', { name: t.teacherChatAdmin.modes.app });
  expect(app.props.accessibilityState.checked).toBe(true);
});
