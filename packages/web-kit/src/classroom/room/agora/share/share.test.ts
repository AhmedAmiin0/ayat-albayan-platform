import type { AgoraScreenKind } from '@ab/schedule';
import { ApiError } from '@ab/client-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createShare } from '@ab/web-kit/classroom/room/agora/share';
import { sdk, sdkError, sdkModule } from '@ab/web-kit/classroom/room/agora/testing/fake-sdk';
import { aSeat } from '@ab/web-kit/classroom/room/agora/testing/seat.builder';

vi.mock('agora-rtc-sdk-ng/esm', async () => {
  const { sdkModule: module } = await import('@ab/web-kit/classroom/room/agora/testing/fake-sdk');
  return module;
});

const CANVAS = Object.assign(new EventTarget(), { id: 'canvas' }) as unknown as MediaStreamTrack;

function open() {
  const refused = vi.fn();
  const changed = vi.fn();
  const grant = vi.fn((kind: AgoraScreenKind) =>
    Promise.resolve({ token: `t-${kind}`, uid: 1001 }),
  );
  const share = createShare({ seat: aSeat(), grant, refused, changed });
  const kind = () => share.shown()?.kind ?? null;
  return { share, grant, refused, changed, kind };
}
const client = (index = 0) => sdk.clients()[index];
const pictureOf = (index = 0) => client(index)?.publish.mock.calls[0]?.[0];

describe('sharing on a second client', () => {
  beforeEach(sdk.reset);

  it('shows my screen with the token of the screen route, without its sound', async () => {
    const { share, grant, changed, kind } = open();
    await share.setScreen(true);
    expect(grant).toHaveBeenCalledExactlyOnceWith('screen');
    expect(client()?.config).toEqual({ mode: 'live', codec: 'vp8', role: 'host' });
    expect(client()?.join).toHaveBeenCalledExactlyOnceWith('app-1', 'room-1', 't-screen', 1001);
    expect(sdkModule.createScreenVideoTrack).toHaveBeenCalledWith(expect.anything(), 'disable');
    expect(pictureOf()?.kind).toBe('screen');
    expect([kind(), share.isMine(1001), share.isMine(1)]).toEqual(['screen', true, false]);
    expect(changed).toHaveBeenCalled();
  });

  it('asks the browser for the screen before anything else, in the tap’s own tick', () => {
    const { share } = open();
    void share.setScreen(true);
    expect(sdkModule.createScreenVideoTrack).toHaveBeenCalledOnce();
  });

  it('stops when it is told, and when the browser’s own button stops it', async () => {
    const { share, kind } = open();
    await share.setScreen(true);
    await share.setScreen(false);
    expect([kind(), pictureOf()?.closed]).toEqual([null, true]);
    expect(client()?.leave).toHaveBeenCalledOnce();

    await share.setScreen(true);
    pictureOf(1)?.emit('track-ended');
    await vi.waitFor(() => expect(client(1)?.leave).toHaveBeenCalledOnce());
    expect(kind()).toBeNull();
  });

  it('puts the board in the place of a running screen, and the other way round', async () => {
    const { share, kind } = open();
    await share.setScreen(true);
    await share.setBoard(CANVAS);
    expect([kind(), pictureOf()?.closed, pictureOf(1)?.kind]).toEqual(['board', true, 'board']);
    expect(client()?.leave).toHaveBeenCalledOnce();
    await share.setScreen(true);
    expect([kind(), pictureOf(1)?.closed]).toEqual(['screen', true]);
  });

  it('stops only its own kind: closing the board leaves a screen on', async () => {
    const { share, kind } = open();
    await share.setScreen(true);
    await share.setBoard(null);
    expect(kind()).toBe('screen');
    await share.stop();
    expect(kind()).toBeNull();
  });

  it('keeps the running share when the person closes the browser’s picker', async () => {
    const { share, kind } = open();
    await share.setBoard(CANVAS);
    sdkModule.createScreenVideoTrack.mockRejectedValueOnce(sdkError('PERMISSION_DENIED'));
    await expect(share.setScreen(true)).rejects.toThrow('PERMISSION_DENIED');
    expect(kind()).toBe('board');
  });

  it('closes the picture when the api or Agora refuses it', async () => {
    const { share, grant, kind } = open();
    const denied = new ApiError(403, { code: 'share_not_allowed' });
    grant.mockRejectedValueOnce(denied);
    await expect(share.setScreen(true)).rejects.toBe(denied);
    expect([sdk.clients().length, kind()]).toEqual([0, null]);
    const screens = sdkModule.createScreenVideoTrack.mock.results;
    expect((await screens[0]?.value)?.closed).toBe(true);
  });

  it('ends when Agora drops the second client', async () => {
    const { share, kind } = open();
    await share.setScreen(true);
    client()?.turns('DISCONNECTED', 'UID_BANNED');
    await vi.waitFor(() => expect(kind()).toBeNull());
    expect(pictureOf()?.closed).toBe(true);
  });

  it('renews its token with the same kind', async () => {
    const { share, grant } = open();
    await share.setBoard(CANVAS);
    client()?.emit('token-privilege-will-expire');
    await vi.waitFor(() => expect(client()?.renewToken).toHaveBeenCalledWith('t-board'));
    expect(grant).toHaveBeenLastCalledWith('board');
  });

  it('leaves nothing on when the room is left, even while it was opening', async () => {
    const { share, grant, kind } = open();
    let answer: (grant: { token: string; uid: number }) => void = () => undefined;
    grant.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    const opening = share.setScreen(true);
    await vi.waitFor(() => expect(grant).toHaveBeenCalledOnce());
    share.close();
    answer({ token: 't', uid: 1001 });
    await expect(opening).rejects.toThrow('Cancelled');
    expect([pictureOf()?.closed, kind()]).toEqual([true, null]);
    expect(client()?.leave).toHaveBeenCalledOnce();
    await expect(share.setScreen(true)).rejects.toThrow('Cancelled');
  });
});
