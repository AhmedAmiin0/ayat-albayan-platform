import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { setAudioModeAsync } from 'expo-audio';
import { Vibration } from 'react-native';
import { t } from '@ab/mobile-kit';
import { PLAYBACK } from '@/inbox/thread/calls/rtc/audio-route';
import type { MediaAnswer as MicAnswer } from '@ab/mobile-kit/room';
import { deferred, fakeRtc, IN_ID, ON, OUT_ID, ringing, routes } from './call-test-kit';
import { mountCalls as mount, placed } from './call-test-mount';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const sentTo = (path: string) =>
  mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])
    .some((c) => c[1] === path);
const mode = jest.mocked(setAudioModeAsync);

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  jest.spyOn(Vibration, 'vibrate').mockImplementation(() => undefined);
  jest.spyOn(Vibration, 'cancel').mockImplementation(() => undefined);
  mockApi.onRead(byPath(routes({ config: ON })));
  mockApi.onWrite(async () => placed);
});

describe('ending a call that is still starting', () => {
  it('during the microphone prompt: nothing is placed and the mic, once opened, is stopped and released', async () => {
    const prompt = deferred<MicAnswer>();
    const rtc = await mount(fakeRtc(() => prompt.promise));
    await fireEvent.press(await screen.findByTestId('call-button'));
    await fireEvent.press(await screen.findByLabelText(t.calls.controls.end));
    await waitFor(() => expect(screen.queryByTestId('call-screen')).toBeNull());
    await act(async () => prompt.resolve('granted'));
    await waitFor(() => expect(rtc.release).toHaveBeenCalled());
    expect(rtc.track.stop).toHaveBeenCalled();
    expect(sentTo('/calls')).toBe(false);
  });

  it('during POST /calls: the call it created is ended; the mic stopped and released', async () => {
    const post = deferred<unknown>();
    mockApi.onWrite(({ method: _m, path }) =>
      path === '/calls' ? post.promise : Promise.resolve(placed),
    );
    const rtc = await mount();
    await fireEvent.press(await screen.findByTestId('call-button'));
    await waitFor(() => expect(sentTo('/calls')).toBe(true));
    await fireEvent.press(screen.getByLabelText(t.calls.controls.end));
    expect(rtc.track.stop).toHaveBeenCalled();
    expect(rtc.release).toHaveBeenCalled();
    await act(async () => post.resolve(placed));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: `/calls/${OUT_ID}/end`,
        body: undefined,
      }),
    );
  });

  it('during the accept: the call taken is ended on WhatsApp', async () => {
    const accept = deferred<unknown>();
    mockApi.onRead(byPath(routes({ config: ON, active: [ringing()] })));
    mockApi.onWrite(({ method: _m, path }) =>
      path.endsWith('/accept') ? accept.promise : Promise.resolve(placed),
    );
    await mount();
    await fireEvent.press(await screen.findByLabelText(t.calls.controls.accept));
    await waitFor(() => expect(sentTo(`/calls/${IN_ID}/accept`)).toBe(true));
    await fireEvent.press(await screen.findByLabelText(t.calls.controls.end));
    await act(async () => accept.resolve(ringing({ status: 'active' })));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: `/calls/${IN_ID}/end`,
        body: undefined,
      }),
    );
  });
});

describe('the audio around a call', () => {
  it('mute and speaker chosen before the peer exists are applied to it', async () => {
    const prompt = deferred<MicAnswer>();
    mockApi.onRead(byPath(routes({ config: ON, active: [placed] })));
    const rtc = await mount(fakeRtc(() => prompt.promise));
    await fireEvent.press(await screen.findByTestId('call-button'));
    await fireEvent.press(await screen.findByLabelText(t.calls.controls.mute));
    await fireEvent.press(screen.getByLabelText(t.calls.controls.speaker));
    await act(async () => prompt.resolve('granted'));
    await waitFor(() => expect(rtc.peers).toHaveLength(1));
    expect(rtc.track.enabled).toBe(false);
    expect(mode).toHaveBeenLastCalledWith(
      expect.objectContaining({ allowsRecording: true, shouldRouteThroughEarpiece: false }),
    );
  });

  it('a refused microphone after the speaker was chosen restores the playback mode, and says so', async () => {
    const prompt = deferred<MicAnswer>();
    await mount(fakeRtc(() => prompt.promise));
    await fireEvent.press(await screen.findByTestId('call-button'));
    await fireEvent.press(await screen.findByLabelText(t.calls.controls.speaker));
    await act(async () => prompt.resolve('denied'));
    expect(await screen.findByText(t.calls.mic.denied)).toBeTruthy();
    expect(mode).toHaveBeenLastCalledWith(PLAYBACK);
  });

  it("refused for good: the notice offers the app's settings", async () => {
    await mount(fakeRtc(async () => 'blocked'));
    await fireEvent.press(await screen.findByTestId('call-button'));
    expect(await screen.findByText(t.calls.mic.openSettings)).toBeTruthy();
  });
});

describe('the server rows', () => {
  it('a slow poll begun before the call existed does not end it', async () => {
    const slow = deferred<ReturnType<typeof ringing>[]>();
    let first = true;
    mockApi.onRead(
      byPath(
        routes({
          config: ON,
          active: () => (first ? ((first = false), slow.promise) : Promise.resolve([placed])),
        }),
      ),
    );
    await mount();
    await fireEvent.press(await screen.findByTestId('call-button'));
    await waitFor(() => expect(sentTo('/calls')).toBe(true));
    await act(async () => slow.resolve([]));
    expect(screen.getByTestId('call-screen')).toBeTruthy();
    expect(sentTo(`/calls/${OUT_ID}/end`)).toBe(false);
  });
});
