import { createClient } from 'agora-rtc-sdk-ng/esm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createSound, watchSpeakers } from '@ab/web-kit/classroom/room/agora/media';
import { setUpSdk } from '@ab/web-kit/classroom/room/agora/sdk';
import { sdk, sdkModule } from '@ab/web-kit/classroom/room/agora/testing/fake-sdk';

vi.mock('agora-rtc-sdk-ng/esm', async () => {
  const { sdkModule: module } = await import('@ab/web-kit/classroom/room/agora/testing/fake-sdk');
  return module;
});

beforeEach(sdk.reset);

describe('the SDK’s own settings', () => {
  it('writes errors only and uploads nothing', () => {
    setUpSdk();
    expect(sdkModule.setLogLevel).toHaveBeenCalledWith(3);
    expect(sdkModule.disableLogUpload).toHaveBeenCalledOnce();
  });
});

describe('the sound the browser held back', () => {
  it('is allowed until the browser refuses, and again after a tap', async () => {
    setUpSdk();
    const changed = vi.fn();
    const sound = createSound(changed);
    expect(sound.isAllowed()).toBe(true);
    sdk.refusesSound();
    expect(sound.isAllowed()).toBe(false);
    await sound.play();
    expect(sound.isAllowed()).toBe(true);
    expect(changed).toHaveBeenCalledTimes(2);
  });

  it('stays blocked when the browser refuses the tap too', async () => {
    setUpSdk();
    const sound = createSound(vi.fn());
    sdk.refusesSound();
    sdkModule.resumeAudioContext.mockRejectedValueOnce(new Error('NotAllowedError'));
    await expect(sound.play()).rejects.toThrow('NotAllowedError');
    expect(sound.isAllowed()).toBe(false);
  });

  it('hears nothing more once the room is left', () => {
    setUpSdk();
    const changed = vi.fn();
    createSound(changed).stop();
    sdk.refusesSound();
    expect(changed).not.toHaveBeenCalled();
  });
});

describe('who speaks', () => {
  it('follows the volumes, and says so only when it is someone else', () => {
    const changed = vi.fn();
    const speaks = watchSpeakers(createClient(), changed);
    const hears = (volumes: Record<number, number>) =>
      sdk.main().emit(
        'volume-indicator',
        Object.entries(volumes).map(([uid, level]) => ({ uid: Number(uid), level })),
      );
    hears({ 11: 72, 12: 40 });
    expect([speaks(11), speaks(12)]).toEqual([true, false]);
    hears({ 11: 90, 12: 10 });
    expect(changed).toHaveBeenCalledOnce();
    hears({ 12: 65 });
    expect([speaks(11), speaks(12)]).toEqual([false, true]);
    hears({});
    expect(speaks(12)).toBe(false);
    expect(changed).toHaveBeenCalledTimes(3);
  });
});
