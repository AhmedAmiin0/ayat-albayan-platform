import { describe, expect, it, vi } from 'vitest';
import { openRoom } from '@ab/web-kit/classroom/room/agora/testing/agora-room.fixture';
import { sdk } from '@ab/web-kit/classroom/room/agora/testing/fake-sdk';
import { aPerson } from '@ab/web-kit/classroom/room/agora/testing/people.builder';
import { aPeer } from '@ab/web-kit/classroom/room/agora/testing/peer.fixture';
import { aSeat } from '@ab/web-kit/classroom/room/agora/testing/seat.builder';

vi.mock('agora-rtc-sdk-ng/esm', async () => {
  const fake = await import('@ab/web-kit/classroom/room/agora/testing/fake-sdk');
  return fake.sdkModule;
});

const TEACHER = aPerson(9, { role: 'teacher' });

describe('sharing in an Agora room', () => {
  it('shows my screen in one tile, though my second client is in the channel too', async () => {
    const { room, client, connect, keys } = openRoom();
    await connect();
    await room.setShare(true);
    client.shows(client.comes(1001), 'video');
    expect(keys()).toEqual(['teacher-1', 'teacher-1:screen']);
    expect(client.subscribe).not.toHaveBeenCalled();
    expect(room.snapshot()).toMatchObject({ shareOn: true, boardShareOn: false });
    await room.setShare(false);
    expect(room.snapshot().shareOn).toBe(false);
  });

  it('knows the second client a page reload left behind', async () => {
    const { client, connect, named, keys } = openRoom();
    await connect();
    await named();
    client.shows(client.comes(1001), 'video');
    expect(client.subscribe).not.toHaveBeenCalled();
    expect(keys()).toEqual(['teacher-1']);
  });

  it('a guest may share once staff allow it, and stops when they take it back', async () => {
    const seat = aSeat({ role: 'guest', agora: { ...aSeat().agora, identity: 'guest-1' } });
    const { room, client, people, connect } = openRoom([TEACHER], seat, aPerson(1));
    await connect();
    client.comes(9);
    const teacher = aPeer(client, 9);
    const says = (allow: boolean) => {
      people[0] = aPerson(1, { share_allowed: allow });
      return teacher.say({ t: 'share', to: 'guest-1', allow }, { topic: 'ab-room' });
    };
    expect(room.snapshot().shareAllowed).toBe(false);
    await says(true);
    await vi.waitFor(() => expect(room.snapshot().shareAllowed).toBe(true));
    await room.setShare(true);
    expect(room.snapshot().shareOn).toBe(true);
    await says(false);
    await vi.waitFor(() => expect(room.snapshot().shareOn).toBe(false));
    expect(sdk.screen().leave).toHaveBeenCalledOnce();
  });
});
