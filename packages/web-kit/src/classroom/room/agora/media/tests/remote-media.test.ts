import { createClient } from 'agora-rtc-sdk-ng/esm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reportWebError } from '@ab/web-kit/boot/web-errors';
import { watchRemote } from '@ab/web-kit/classroom/room/agora/media';
import type { FakeUser } from '@ab/web-kit/classroom/room/agora/testing/fake-rtc';
import { sdk } from '@ab/web-kit/classroom/room/agora/testing/fake-sdk';

vi.mock('@ab/web-kit/boot/web-errors', () => ({ reportWebError: vi.fn() }));
vi.mock('agora-rtc-sdk-ng/esm', async () => {
  const { sdkModule } = await import('@ab/web-kit/classroom/room/agora/testing/fake-sdk');
  return sdkModule;
});

const LOW_STREAM = 1;
const MINE = 1001;

type Gone = Pick<ReturnType<typeof open>, 'client' | 'stop'> & { user: FakeUser };

function open() {
  const showed = vi.fn();
  const changed = vi.fn();
  const { stop } = watchRemote({
    client: createClient(),
    isMine: (uid) => uid === MINE,
    showed,
    changed,
  });
  return { client: sdk.main(), showed, changed, stop };
}

describe('the others’ sound and picture on Agora', () => {
  beforeEach(sdk.reset);

  it('plays a sound as it comes', async () => {
    const { client, changed } = open();
    const user = client.comes(11);
    client.shows(user, 'audio');
    await vi.waitFor(() => expect(user.audioTrack?.play).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(changed).toHaveBeenCalled());
  });

  it('takes the small picture when the network is weak', async () => {
    const { client, showed } = open();
    client.shows(client.comes(11), 'video');
    expect(showed).toHaveBeenCalledExactlyOnceWith(11);
    await vi.waitFor(() =>
      expect(client.setStreamFallbackOption).toHaveBeenCalledExactlyOnceWith(11, LOW_STREAM),
    );
  });

  it('says so when a picture gets another track, with the new one in place, or stops', async () => {
    const { client, changed } = open();
    const user = client.comes(11);
    client.shows(user, 'video');
    await vi.waitFor(() => expect(changed).toHaveBeenCalledOnce());
    const shown: (string | undefined)[] = [];
    changed.mockImplementation(() => shown.push(user.videoTrack?.media.id));
    user.videoTrack?.replaces();
    await vi.waitFor(() => expect(changed).toHaveBeenCalledTimes(2));
    expect(shown).toEqual([user.videoTrack?.media.id]);
    client.hides(user, 'video');
    expect(changed).toHaveBeenCalledTimes(3);
  });

  it('says so once, however often the camera went off and on', async () => {
    const { client, changed } = open();
    const user = client.comes(11);
    const goesOn = async () => {
      changed.mockClear();
      client.shows(user, 'video');
      await vi.waitFor(() => expect(changed).toHaveBeenCalledOnce());
    };
    await goesOn();
    client.hides(user, 'video');
    await goesOn();
    user.videoTrack?.replaces();
    await Promise.resolve();
    expect(changed).toHaveBeenCalledTimes(2);
  });

  it('takes in nothing of this page’s own screen', () => {
    const { client, showed } = open();
    const mine = client.comes(MINE);
    client.shows(mine, 'video');
    client.shows(mine, 'audio');
    expect(client.subscribe).not.toHaveBeenCalled();
    expect(showed).not.toHaveBeenCalled();
  });

  it('goes on when a sound was taken back before we had it', async () => {
    const { client, changed } = open();
    client.subscribe.mockRejectedValueOnce(new Error('INVALID_REMOTE_USER'));
    client.shows(client.comes(11), 'audio');
    await vi.waitFor(() => expect(changed).toHaveBeenCalledOnce());
  });
});

describe('a sound or picture that could not be taken in', () => {
  beforeEach(() => {
    sdk.reset();
    vi.mocked(reportWebError).mockClear();
    vi.useFakeTimers();
  });
  afterEach(() => void vi.useRealTimers());
  const failure = new Error('SUBSCRIBE_FAILED');

  it('is asked for again while it is still sent', async () => {
    const { client, changed } = open();
    client.subscribe.mockRejectedValueOnce(failure).mockRejectedValueOnce(failure);
    const user = client.comes(11);
    client.shows(user, 'audio');
    await vi.advanceTimersByTimeAsync(3000);
    expect(client.subscribe).toHaveBeenCalledTimes(3);
    expect(user.audioTrack?.play).toHaveBeenCalledOnce();
    expect(changed).toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(client.subscribe).toHaveBeenCalledTimes(3);
    expect(reportWebError).not.toHaveBeenCalled();
  });

  it.each([
    ['taken back', ({ client, user }: Gone) => client.hides(user, 'video')],
    ['whose person left', ({ client, user }: Gone) => client.goes(user)],
    ['of a room that was left', ({ stop }: Gone) => stop()],
  ])('is let go when %s', async (_what, goes) => {
    const { client, stop } = open();
    client.subscribe.mockRejectedValueOnce(failure);
    const user = client.comes(11);
    client.shows(user, 'video');
    await vi.advanceTimersByTimeAsync(500);
    goes({ client, user, stop });
    await vi.advanceTimersByTimeAsync(10_000);
    expect(client.subscribe).toHaveBeenCalledOnce();
  });

  it('is reported after the last try, and asked for once more after a drop', async () => {
    const { client } = open();
    client.subscribe.mockRejectedValue(failure);
    const user = client.comes(11);
    client.shows(user, 'audio');
    await vi.advanceTimersByTimeAsync(20_000);
    expect(client.subscribe).toHaveBeenCalledTimes(4);
    expect(reportWebError).toHaveBeenCalledExactlyOnceWith(failure);
    client.turns('RECONNECTING');
    client.turns('CONNECTED');
    expect(client.subscribe).toHaveBeenCalledTimes(5);
    client.turns('CONNECTED');
    expect(client.subscribe).toHaveBeenCalledTimes(5);
  });
});
