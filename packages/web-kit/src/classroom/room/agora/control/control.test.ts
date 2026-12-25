import type { AgoraPerson, JoinRole, RoomControl } from '@ab/schedule';
import { describe, expect, it, vi } from 'vitest';
import { createControl } from '@ab/web-kit/classroom/room/agora/control';
import { createDirectory } from '@ab/web-kit/classroom/room/agora/people';
import { aPerson } from '@ab/web-kit/classroom/room/agora/testing/people.builder';

const TEACHER = aPerson(1, { role: 'teacher' });
const GUEST = aPerson(2);
const OTHER = aPerson(3);
const bytes = (message: unknown) => new TextEncoder().encode(JSON.stringify(message));

async function open(role: JoinRole = 'guest') {
  const load = vi.fn(() => Promise.resolve([TEACHER, GUEST, OTHER]));
  const directory = createDirectory({ load, changed: () => undefined, final: () => false });
  await directory.refresh();
  load.mockClear();
  const send = vi.fn((_payload: Uint8Array, _opts: object) => Promise.resolve());
  const mute = vi.fn(() => Promise.resolve());
  const me = { identity: `${role}-2`, role };
  const control = createControl({ me, directory, send, mute });
  const hear = (message: unknown, from: AgoraPerson) => control.hear(bytes(message), from);
  return { control, load, send, mute, hear };
}
const mute: RoomControl = { t: 'mute', to: 'guest-2', source: 'microphone' };
const share: RoomControl = { t: 'share', to: 'guest-2', allow: true };

describe('the engine’s own messages', () => {
  it('sends a mute to its target alone, and a share grant to everyone', async () => {
    const { control, send, load } = await open('teacher');
    await control.send(mute);
    expect(send).toHaveBeenLastCalledWith(bytes(mute), { topic: 'ab-room', to: ['guest-2'] });
    expect(load).not.toHaveBeenCalled();
    await control.send(share);
    expect(send).toHaveBeenLastCalledWith(bytes(share), { topic: 'ab-room' });
    await vi.waitFor(() => expect(load).toHaveBeenCalledOnce());
  });

  it('mutes itself when staff may mute it', async () => {
    const page = await open();
    await page.hear(mute, TEACHER);
    expect(page.mute).toHaveBeenCalledExactlyOnceWith('microphone');
  });

  it('ignores a mute for someone else, or from someone who may not', async () => {
    const page = await open();
    await page.hear({ ...mute, to: 'guest-3' }, TEACHER);
    await page.hear(mute, OTHER);
    const teacher = await open('teacher');
    await teacher.hear({ ...mute, to: 'teacher-2' }, GUEST);
    expect(page.mute).not.toHaveBeenCalled();
    expect(teacher.mute).not.toHaveBeenCalled();
  });

  it('asks the api who may share, on every page, but only at the word of staff', async () => {
    const page = await open();
    await page.hear(share, OTHER);
    expect(page.load).not.toHaveBeenCalled();
    await page.hear(share, TEACHER);
    await page.hear({ ...share, to: 'guest-3', allow: false }, TEACHER);
    expect(page.load).toHaveBeenCalledTimes(2);
  });

  it('drops what it cannot read', async () => {
    const page = await open();
    await page.hear({ t: 'mute', to: 'guest-2', source: 'speaker' }, TEACHER);
    await page.control.hear(new Uint8Array([0xff, 0x7b]), TEACHER);
    expect(page.mute).not.toHaveBeenCalled();
  });
});
