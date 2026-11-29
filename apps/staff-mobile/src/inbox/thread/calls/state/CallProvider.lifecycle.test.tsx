import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus, Vibration } from 'react-native';
import { t } from '@ab/mobile-kit';
import { callConfigQuery } from '@/inbox/thread/calls/api/calls-api';
import { ON, OUT_ID, routes } from './call-test-kit';
import { mountCalls as mount, placed } from './call-test-mount';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  jest.spyOn(Vibration, 'vibrate').mockImplementation(() => undefined);
  jest.spyOn(Vibration, 'cancel').mockImplementation(() => undefined);
  mockApi.onRead(byPath(routes({ config: ON })));
  mockApi.onWrite(async () => placed);
});

describe('the app and the setting around a live call', () => {
  it('calls switched off mid-call: the call is hung up', async () => {
    mockApi.onRead(byPath(routes({ config: ON, active: [placed] })));
    const { client } = await mount();
    await fireEvent.press(await screen.findByTestId('call-button'));
    await screen.findByTestId('call-screen');
    mockApi.onRead(byPath(routes({ config: { ...ON, enabled: false }, active: [] })));
    await act(async () => {
      await client.refetchQueries({ queryKey: callConfigQuery.queryKey });
    });
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: `/calls/${OUT_ID}/end`,
        body: undefined,
      }),
    );
  });

  it('back from the background during a call: a calm notice that the call may have been silent', async () => {
    // Every AppState listener (the query focus manager registers one too), not only the last.
    const handlers: ((s: AppStateStatus) => void)[] = [];
    const change = (s: AppStateStatus) => handlers.forEach((h) => h(s));
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
      handlers.push(handler);
      return { remove: () => undefined };
    });
    mockApi.onRead(byPath(routes({ config: ON, active: [placed] })));
    await mount();
    await fireEvent.press(await screen.findByTestId('call-button'));
    await screen.findByTestId('call-screen');
    await act(async () => change('background'));
    await act(async () => change('active'));
    expect(await screen.findByText(t.calls.backgrounded)).toBeTruthy();
  });
});
