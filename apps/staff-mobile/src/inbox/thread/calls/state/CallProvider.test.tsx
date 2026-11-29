import { aMessageView } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Vibration } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { CallButton } from '@/inbox/thread/calls/entries/CallButton';
import { CallProvider } from './CallProvider';
import { fakeRtc, IN_ID, OFF, ON, OUT_ID, ringing, routes } from './call-test-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/inbox/thread/calls/rtc/audio-route', () => ({
  routeCallAudio: jest.fn(async () => undefined),
  restorePlayback: jest.fn(async () => undefined),
}));

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const ui = () => (
  <SafeAreaProvider initialMetrics={metrics}>
    <CallProvider rtc={fakeRtc().deps}>
      <CallButton phone="+966501234567" name="أم سهيلة" canSend />
    </CallProvider>
  </SafeAreaProvider>
);

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  jest.spyOn(Vibration, 'vibrate').mockImplementation(() => undefined);
  jest.spyOn(Vibration, 'cancel').mockImplementation(() => undefined);
  mockApi.onWrite(async ({ method: _m, path }) => ({
    ...ringing(),
    id: path === '/calls' ? OUT_ID : IN_ID,
    status: 'connecting',
  }));
});

test('off: only /calls/config is asked, no phone icon, no ring', async () => {
  mockApi.onRead(byPath(routes({ config: OFF, active: [ringing()] })));
  await renderWithQuery(ui());
  await waitFor(() =>
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/calls/config' }),
  );
  expect(
    mockApi
      .reads()
      .map((r): [string] => [r.path])
      .map((c) => c[0]),
  ).toEqual(['/calls/config']);
  expect(screen.queryByTestId('call-button')).toBeNull();
  expect(Vibration.vibrate).not.toHaveBeenCalled();
});

test("an incoming call rings full screen; «قبول» posts our answer to the family's offer", async () => {
  mockApi.onRead(byPath(routes({ config: ON, active: [ringing()] })));
  await renderWithQuery(ui());
  expect(await screen.findByTestId('incoming-call')).toBeTruthy();
  expect(Vibration.vibrate).toHaveBeenCalled();
  await fireEvent.press(screen.getByLabelText(t.calls.controls.accept));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: `/calls/${IN_ID}/accept`,
      body: { sdp: 'v=0 our answer' },
    }),
  );
});

test('«رفض» rejects on WhatsApp and stops the ring at once', async () => {
  mockApi.onRead(byPath(routes({ config: ON, active: [ringing()] })));
  await renderWithQuery(ui());
  await fireEvent.press(await screen.findByLabelText(t.calls.controls.decline));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: `/calls/${IN_ID}/reject`,
      body: undefined,
    }),
  );
  await waitFor(() => expect(screen.queryByTestId('incoming-call')).toBeNull());
  expect(Vibration.cancel).toHaveBeenCalled();
});

test('the phone icon: with permission, our gathered offer goes to POST /calls once', async () => {
  mockApi.onRead(byPath(routes({ config: ON })));
  await renderWithQuery(ui());
  await fireEvent.press(await screen.findByTestId('call-button'));
  await waitFor(() =>
    expect(
      mockApi
        .writes()
        .map((r): [string, string, unknown] => [r.method, r.path, r.body])
        .filter((c) => c[1] === '/calls'),
    ).toHaveLength(1),
  );
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/calls',
    body: expect.objectContaining({ phone: '+966501234567', sdp: 'v=0 our offer' }),
  });
  expect(await screen.findByTestId('call-screen')).toBeTruthy();
});

test('no permission inside the window: «اطلب إذن الاتصال» sends the request through the API', async () => {
  mockApi.onRead(byPath(routes({ config: ON, permission: 'request' })));
  mockApi.onWrite(() => aMessageView({ phone_e164: '+966501234567' }));
  await renderWithQuery(ui());
  await fireEvent.press(await screen.findByTestId('call-button'));
  await fireEvent.press(await screen.findByText(t.calls.permission.request));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/calls/permission/%2B966501234567/request',
      body: expect.objectContaining({ clientRequestId: expect.any(String) }),
    }),
  );
  expect(await screen.findByText(t.calls.permission.requestSent)).toBeTruthy();
  expect(
    mockApi
      .writes()
      .map((r): [string, string, unknown] => [r.method, r.path, r.body])
      .some((c) => c[1] === '/calls'),
  ).toBe(false);
});

test('outside the window it only explains: a template is needed', async () => {
  mockApi.onRead(byPath(routes({ config: ON, permission: 'needs_template' })));
  await renderWithQuery(ui());
  await fireEvent.press(await screen.findByTestId('call-button'));
  expect(await screen.findByText(t.calls.permission.needsTemplate)).toBeTruthy();
  expect(screen.queryByText(t.calls.permission.request)).toBeNull();
});
