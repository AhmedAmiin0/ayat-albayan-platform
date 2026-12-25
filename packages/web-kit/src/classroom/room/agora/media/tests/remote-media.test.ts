import { createClient } from 'agora-rtc-sdk-ng/esm';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { watchRemote } from '@ab/web-kit/classroom/room/agora/media';
import { sdk } from '@ab/web-kit/classroom/room/agora/testing/fake-sdk';

vi.mock('agora-rtc-sdk-ng/esm', async () => {
  const { sdkModule } = await import('@ab/web-kit/classroom/room/agora/testing/fake-sdk');
  return sdkModule;
});

const LOW_STREAM = 1;
const MINE = 1001;

function open() {
  const showed = vi.fn();
  const changed = vi.fn();
  watchRemote({ client: createClient(), isMine: (uid) => uid === MINE, showed, changed });
  return { client: sdk.main(), showed, changed };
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

  it('says so when a picture gets another track or stops', async () => {
    const { client, changed } = open();
    const user = client.comes(11);
    client.shows(user, 'video');
    await vi.waitFor(() => expect(changed).toHaveBeenCalledOnce());
    user.videoTrack?.replaces();
    client.hides(user, 'video');
    expect(changed).toHaveBeenCalledTimes(3);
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
