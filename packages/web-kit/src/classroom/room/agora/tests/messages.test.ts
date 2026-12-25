import type { RoomControl } from '@ab/schedule';
import { describe, expect, it, vi } from 'vitest';
import type { DataPacketIn } from '@ab/web-kit/classroom/room/components/room-types';
import { openRoom } from '@ab/web-kit/classroom/room/agora/testing/agora-room.fixture';
import { aPeer, readSent } from '@ab/web-kit/classroom/room/agora/testing/peer.fixture';
import { aPerson } from '@ab/web-kit/classroom/room/agora/testing/people.builder';
import { aSeat } from '@ab/web-kit/classroom/room/agora/testing/seat.builder';

vi.mock('agora-rtc-sdk-ng/esm', async () => {
  const fake = await import('@ab/web-kit/classroom/room/agora/testing/fake-sdk');
  return fake.sdkModule;
});

const GUEST = aPerson(11);
const GUARDIAN = aPerson(12, { role: 'guardian' });
const ADMIN = aPerson(13, { role: 'admin' });
const bytes = new TextEncoder().encode('السلام عليكم');

async function connected(seat = aSeat()) {
  const page = openRoom([GUEST, GUARDIAN, ADMIN], seat);
  const heard: DataPacketIn[] = [];
  page.room.onData((packet) => heard.push(packet));
  await page.connect();
  await page.named();
  return { ...page, heard };
}

describe('messages in an Agora room', () => {
  it('says who sent each by the uid Agora vouches for', async () => {
    const { client, heard } = await connected();
    await aPeer(client, 11).send(bytes, { topic: 'chat' });
    await vi.waitFor(() => expect(heard).toHaveLength(1));
    expect(heard[0]).toMatchObject({
      topic: 'chat',
      from: { identity: 'guest-11', role: 'guest' },
    });
    expect(new TextDecoder().decode(heard[0]?.bytes)).toBe('السلام عليكم');
  });

  it('drops a guardian’s, an unknown person’s, and what is for someone else', async () => {
    const { client, heard, api } = await connected();
    await aPeer(client, 12).send(bytes, { topic: 'chat' });
    await aPeer(client, 99).send(bytes, { topic: 'chat' });
    await vi.waitFor(() => expect(api.people).toHaveBeenCalledTimes(2));
    await aPeer(client, 11).send(bytes, { topic: 'chat', to: ['admin-13'] });
    await aPeer(client, 11).send(bytes, { topic: 'board', to: ['teacher-1'] });
    await vi.waitFor(() => expect(heard.map((x) => x.topic)).toEqual(['board']));
  });

  it('sends mine to everyone or to the people named', async () => {
    const { room, client } = await connected();
    await room.sendData(bytes, { topic: 'board', to: ['guest-11'] });
    expect(client.sendStreamMessage).toHaveBeenCalledExactlyOnceWith(expect.anything(), true);
    expect(await readSent(client, 'guest-11')).toEqual([
      { topic: 'board', to: ['guest-11'], text: 'السلام عليكم' },
    ]);
  });

  it('leaves the others their part of the channel; a guardian needs none', async () => {
    const sentIn = async (uids: number[]) => {
      const { room, client } = await connected();
      uids.forEach((uid) => client.comes(uid));
      const words = Array.from({ length: 30 }, () => room.sendData(bytes, { topic: 'chat' }));
      await new Promise((done) => void setTimeout(done, 100));
      room.disconnect();
      await Promise.allSettled(words);
      return client.sendStreamMessage.mock.calls.length;
    };
    expect(await sentIn([11, 12])).toBe(15);
    expect(await sentIn([11, 12, 13])).toBe(10);
  });

  it('sends nothing from a guardian’s page', async () => {
    const seat = aSeat({ role: 'guardian' });
    const { room, client } = await connected(seat);
    await room.sendData(bytes, { topic: 'board' });
    expect(client.sendStreamMessage).not.toHaveBeenCalled();
  });

  it('still holds the call when the SDK cannot send', async () => {
    const { room, client } = await connected();
    Object.assign(client, { sendStreamMessage: undefined });
    await expect(room.sendData(bytes, { topic: 'chat' })).rejects.toThrow('data_stream_missing');
    expect(room.snapshot().status).toBe('connected');
  });
});

describe('a mute in an Agora room', () => {
  const mute = (source: 'microphone' | 'camera'): RoomControl => ({
    t: 'mute',
    to: 'teacher-1',
    source,
  });

  it('turns my device off at the word of staff above me, says so, and I may turn it on', async () => {
    const { room, client, heard } = await connected();
    const moderated = vi.fn();
    room.onModerated(moderated);
    await aPeer(client, 13).say(mute('microphone'), { topic: 'ab-room' });
    await vi.waitFor(() =>
      expect(moderated).toHaveBeenCalledExactlyOnceWith({ source: 'microphone' }),
    );
    expect(room.snapshot().micOn).toBe(false);
    await aPeer(client, 13).say(mute('microphone'), { topic: 'ab-room' });
    await room.setMic(true);
    expect(room.snapshot().micOn).toBe(true);
    expect(moderated).toHaveBeenCalledOnce();
    expect(heard).toEqual([]);
  });

  it('is not obeyed from a guest, and my own tap is not a mute by staff', async () => {
    const { room, client } = await connected();
    const moderated = vi.fn();
    room.onModerated(moderated);
    await aPeer(client, 11).say(mute('camera'), { topic: 'ab-room' });
    await room.setCamera(false);
    await room.setCamera(true);
    expect(room.snapshot().camOn).toBe(true);
    expect(moderated).not.toHaveBeenCalled();
  });

  it('tells its target when I am the one who mutes', async () => {
    const { room, client } = await connected();
    await room.sendControl({ t: 'mute', to: 'guest-11', source: 'camera' });
    expect(await readSent(client, 'guest-11')).toEqual([
      expect.objectContaining({ topic: 'ab-room', to: ['guest-11'] }),
    ]);
  });
});
