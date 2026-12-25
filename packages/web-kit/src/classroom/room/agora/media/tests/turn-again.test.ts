import { createClient } from 'agora-rtc-sdk-ng/esm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mediaErrorText } from '@ab/web-kit/classroom/room/livekit/errors';
import { createLocalMedia } from '@ab/web-kit/classroom/room/agora/media';
import { sdk, sdkError, sdkModule } from '@ab/web-kit/classroom/room/agora/testing/fake-sdk';
import { t } from '@ab/web-kit/lib/i18n/i18n';

vi.mock('agora-rtc-sdk-ng/esm', async () => {
  const { sdkModule: module } = await import('@ab/web-kit/classroom/room/agora/testing/fake-sdk');
  return module;
});

const { createCameraVideoTrack: openCamera } = sdkModule;
const published = () => sdk.main().publish.mock.calls.map(([track]) => track);

/** A camera opened on the chosen webcam, then turned off. */
async function turnedOff() {
  const { camera, close } = createLocalMedia({ client: createClient(), changed: vi.fn() });
  await camera.set(true, 'cam-3');
  await camera.set(false);
  const [track] = published();
  if (!track) throw new Error('no camera');
  return { camera, close, track };
}

describe('turning the camera on again', () => {
  beforeEach(sdk.reset);

  it('goes on with the default one when the chosen webcam is not there any more', async () => {
    const { camera, track } = await turnedOff();
    track.setEnabled.mockRejectedValueOnce(sdkError('DEVICE_NOT_FOUND'));
    await camera.set(true);
    expect(openCamera).toHaveBeenLastCalledWith({ encoderConfig: '480p_1' });
    expect([track.closed, published().length, camera.isOn()]).toEqual([true, 2, true]);
  });

  it('says in the words of the device why it cannot, and can be tried again', async () => {
    const { camera, track } = await turnedOff();
    track.setEnabled.mockRejectedValueOnce(sdkError('PERMISSION_DENIED'));
    const error = await camera.set(true).catch((reason: unknown) => reason);
    expect(mediaErrorText('cam', error)).toBe(t.classroom.error.cam_denied);
    expect(camera.isOn()).toBe(false);
    await camera.set(true);
    expect([published().length, camera.isOn()]).toEqual([1, true]);
  });

  it.each([
    ['opens', () => Promise.resolve()],
    ['fails', () => Promise.reject(sdkError('DEVICE_NOT_FOUND'))],
  ])('leaves no camera on when it %s after the room was left', async (_what, turn) => {
    const { camera, close, track } = await turnedOff();
    track.setEnabled.mockImplementationOnce(() => {
      close();
      return turn();
    });
    await expect(camera.set(true)).rejects.toThrow('Cancelled');
    expect(track.media.stop).toHaveBeenCalled();
    expect([openCamera.mock.calls.length, camera.isOn()]).toEqual([1, false]);
  });
});
