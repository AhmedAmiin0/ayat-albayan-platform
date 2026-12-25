import { createClient } from 'agora-rtc-sdk-ng/esm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mediaErrorText } from '@ab/web-kit/classroom/room/livekit/errors';
import { createLocalMedia } from '@ab/web-kit/classroom/room/agora/media';
import { sdk, sdkError, sdkModule } from '@ab/web-kit/classroom/room/agora/testing/fake-sdk';
import { FakeTrack } from '@ab/web-kit/classroom/room/agora/testing/fake-track';
import { t } from '@ab/web-kit/lib/i18n/i18n';

vi.mock('agora-rtc-sdk-ng/esm', async () => {
  const { sdkModule: module } = await import('@ab/web-kit/classroom/room/agora/testing/fake-sdk');
  return module;
});

const { createMicrophoneAudioTrack: openMic, createCameraVideoTrack: openCamera } = sdkModule;

function open() {
  const changed = vi.fn();
  const media = createLocalMedia({ client: createClient(), changed });
  return { media, changed, client: sdk.main() };
}
const published = () => sdk.main().publish.mock.calls.map(([track]) => track.kind);

describe('my microphone and camera on Agora', () => {
  beforeEach(sdk.reset);

  it('starts both on the chosen devices, the camera at 480p', async () => {
    const { media } = open();
    const choice = { mic: true, cam: true, micId: 'mic-2', camId: 'cam-3' };
    expect(await media.start(choice)).toEqual([]);
    expect(openMic).toHaveBeenCalledExactlyOnceWith({
      AEC: true,
      AGC: true,
      ANS: true,
      microphoneId: 'mic-2',
    });
    expect(openCamera).toHaveBeenCalledExactlyOnceWith({
      encoderConfig: '480p_8',
      cameraId: 'cam-3',
    });
    expect(published()).toEqual(['mic', 'camera']);
    expect([media.mic.isOn(), media.camera.isOn()]).toEqual([true, true]);
  });

  it('leaves off what the device check turned off, and opens it on the first tap', async () => {
    const { media } = open();
    await media.start({ mic: false, cam: false });
    expect(published()).toEqual([]);
    await media.camera.set(true);
    expect(published()).toEqual(['camera']);
    await media.mic.set(false);
    expect(openMic).not.toHaveBeenCalled();
  });

  it('uses the default device when the chosen one is gone', async () => {
    openMic.mockRejectedValueOnce(sdkError('CONSTRAINT_NOT_SATISFIED'));
    const { media } = open();
    expect(await media.start({ mic: true, cam: false, micId: 'gone' })).toEqual([]);
    expect(openMic).toHaveBeenLastCalledWith({ AEC: true, AGC: true, ANS: true });
    expect(media.mic.isOn()).toBe(true);
  });

  it('returns what could not start, in the words of the device', async () => {
    openMic.mockRejectedValueOnce(sdkError('PERMISSION_DENIED'));
    openCamera.mockRejectedValueOnce(sdkError('DEVICE_NOT_FOUND'));
    const { media } = open();
    const failures = await media.start({ mic: true, cam: true });
    expect(failures.map((x) => [x.device, mediaErrorText(x.device, x.error)])).toEqual([
      ['mic', t.classroom.error.mic_denied],
      ['cam', t.classroom.error.device_missing],
    ]);
    expect([media.mic.isOn(), media.camera.isOn()]).toEqual([false, false]);
  });

  it('shows my camera’s new picture when the browser gives it another track', async () => {
    const { media, changed } = open();
    await media.camera.set(true);
    const mine = sdk.main().publish.mock.calls[0]?.[0];
    const shown: (string | undefined)[] = [];
    changed.mockImplementation(() => shown.push(mine?.media.id));
    mine?.replaces();
    await Promise.resolve();
    expect(shown).toEqual([mine?.media.id]);
  });

  it('mutes the microphone but closes the camera, whose light must go out', async () => {
    const { media } = open();
    await media.start({ mic: true, cam: true });
    const [mic, camera] = [media.mic.track(), media.camera.track()];
    await media.mic.set(false);
    await media.camera.set(false);
    expect(mic?.setMuted).toHaveBeenCalledExactlyOnceWith(true);
    expect(camera?.setEnabled).toHaveBeenCalledExactlyOnceWith(false);
    expect([media.mic.isOn(), media.camera.isOn()]).toEqual([false, false]);
    await media.mic.set(true);
    expect(mic?.setMuted).toHaveBeenLastCalledWith(false);
    expect(openMic).toHaveBeenCalledOnce();
  });

  it('does two quick taps one after the other', async () => {
    const { media } = open();
    await Promise.all([media.camera.set(true), media.camera.set(false)]);
    expect(openCamera).toHaveBeenCalledOnce();
    expect(media.camera.isOn()).toBe(false);
  });

  it('goes on with the default device after an unplug, and shows it closed without one', async () => {
    const { media, client } = open();
    await media.start({ mic: true, cam: false, micId: 'mic-2' });
    const first = client.publish.mock.calls[0]?.[0];
    first?.emit('track-ended');
    await vi.waitFor(() => expect(client.publish).toHaveBeenCalledTimes(2));
    expect(first?.closed).toBe(true);
    await vi.waitFor(() => expect(media.mic.isOn()).toBe(true));

    openMic.mockRejectedValueOnce(sdkError('DEVICE_NOT_FOUND'));
    client.publish.mock.calls[1]?.[0].emit('track-ended');
    await vi.waitFor(() => expect(media.mic.isOn()).toBe(false));
  });

  it('closes a track that was not published, and one that arrives after the room', async () => {
    const { media, client } = open();
    client.publish.mockRejectedValueOnce(new Error('no network'));
    await expect(media.mic.set(true)).rejects.toThrow('no network');
    expect(client.publish.mock.calls[0]?.[0].closed).toBe(true);

    const late = new FakeTrack('camera');
    openCamera.mockImplementationOnce(() => {
      media.close();
      return Promise.resolve(late);
    });
    await expect(media.camera.set(true)).rejects.toThrow('Cancelled');
    expect([late.closed, media.camera.isOn()]).toEqual([true, false]);
  });
});
