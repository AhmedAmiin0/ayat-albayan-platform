import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { openRoom } from '@ab/web-kit/classroom/room/agora/testing/agora-room.fixture';
import { sdkError } from '@ab/web-kit/classroom/room/agora/testing/fake-sdk';
import { aPerson } from '@ab/web-kit/classroom/room/agora/testing/people.builder';

vi.mock('agora-rtc-sdk-ng/esm', async () => {
  const { sdkModule } = await import('@ab/web-kit/classroom/room/agora/testing/fake-sdk');
  return sdkModule;
});

const LARGE = 0;
const SMALL = 1;
const settle = () => vi.advanceTimersByTimeAsync(0);

/** A room of these others, each camera on; `asks` tells which sizes were asked since. */
async function roomOf(uids: number[]) {
  const known = [11, 12, 13, 14, 15].map((uid) => aPerson(uid, { screen_kind: 'screen' }));
  const page = openRoom(known);
  await page.connect({ mic: false, cam: false });
  const { client } = page;
  const users = uids.map((uid) => client.comes(uid));
  const show = async (user: (typeof users)[number]) => {
    client.shows(user, 'video');
    await settle();
  };
  for (const user of users) await show(user);
  const asks = () => client.setRemoteVideoStreamType.mock.calls.splice(0);
  const refuse = () =>
    client.setRemoteVideoStreamType.mockRejectedValueOnce(sdkError('UNEXPECTED_RESPONSE'));
  return { client, users, show, asks, refuse };
}

describe('how large the pictures of an Agora room are', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('leaves up to three cameras large: together they are still HD', async () => {
    const { asks } = await roomOf([11, 12, 13]);
    expect(asks()).toEqual([]);
  });

  it('takes all small from the fourth on, and large again when one goes', async () => {
    const { client, users, asks } = await roomOf([11, 12, 13, 14]);
    expect(asks()).toEqual([11, 12, 13, 14].map((uid) => [uid, SMALL]));
    const [first] = users;
    if (first) client.goes(first);
    await settle();
    expect(asks()).toEqual([12, 13, 14].map((uid) => [uid, LARGE]));
  });

  it('takes the third small beside a shared screen, never the screen', async () => {
    const { client, show, asks } = await roomOf([11, 12, 13]);
    await show(client.comes(1011));
    expect(asks()).toEqual([11, 12, 13].map((uid) => [uid, SMALL]));
  });

  it('asks again for a camera that was off meanwhile', async () => {
    const { client, users, show, asks } = await roomOf([11, 12, 13, 14, 15]);
    asks();
    const [first] = users;
    if (!first) return;
    client.hides(first, 'video');
    await settle();
    expect(asks()).toEqual([]);
    await show(first);
    expect(asks()).toEqual([[11, SMALL]]);
  });

  it('asks once more after a drop for what was refused, not before', async () => {
    const { client, users, show, asks, refuse } = await roomOf([11, 12, 13]);
    refuse();
    await show(client.comes(14));
    expect(asks()).toHaveLength(4);
    const [first] = users;
    if (first) client.shows(first, 'audio');
    await settle();
    expect(asks()).toEqual([]);
    client.turns('CONNECTED');
    expect(asks()).toEqual([[11, SMALL]]);
  });
});
