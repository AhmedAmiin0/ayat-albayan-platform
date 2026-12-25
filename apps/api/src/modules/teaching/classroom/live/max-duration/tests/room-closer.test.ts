import { lessonTarget } from '@/modules/teaching/classroom/recordings/recording-target';
import { describe, expect, it, vi } from 'vitest';
import type { RoomControlRegistry } from '@/modules/teaching/classroom/engines';
import { controlFake } from '@/modules/teaching/classroom/engines/room-control.fakes';
import { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import { http } from '@/modules/teaching/classroom/moderation/moderation.fakes';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import type { RecordingRepo } from '@/modules/teaching/classroom/recordings/recording.repo';
import { RoomCloser } from '@/modules/teaching/classroom/live/max-duration/room-closer';
import { L1, NOW } from './max-duration.fakes';

const room = (name: string) => ({ name, createdAt: NOW });

function closer({ egress = null as string | null } = {}) {
  const livekit = controlFake({ list: vi.fn(async () => [room('on-livekit')]) });
  const agora = controlFake({ list: vi.fn(async () => [room('on-agora')]) });
  const post = http();
  const rooms = {
    configured: true,
    of: vi.fn(async () => agora),
    all: () => [livekit, agora],
  } as unknown as RoomControlRegistry;
  const recordings = { runningEgress: vi.fn(async () => egress) } as unknown as RecordingRepo;
  const api = new LivekitApi(CONFIG, post);
  return { livekit, agora, rooms, post, closer: new RoomCloser(rooms, recordings, api) };
}

describe('RoomCloser over both engines', () => {
  it('lists the open rooms of each', async () => {
    const names = (await closer().closer.list()).map((r) => r.name);
    expect(names).toEqual(['on-livekit', 'on-agora']);
  });

  it('one that cannot answer is left out; when none can, the job must know', async () => {
    const t = closer();
    vi.mocked(t.agora.list).mockRejectedValue(new Error('db down'));
    expect((await t.closer.list()).map((r) => r.name)).toEqual(['on-livekit']);
    vi.mocked(t.livekit.list).mockRejectedValue(new Error('livekit down'));
    await expect(t.closer.list()).rejects.toThrow('livekit down');
  });

  it('closes a room on the engine it is on, without a call to LiveKit', async () => {
    const t = closer();
    expect(await t.closer.close(lessonTarget(L1), NOW)).toBe(true);
    expect(t.rooms.of).toHaveBeenCalledWith(`lesson-${L1}`);
    expect(t.agora.close).toHaveBeenCalledWith(`lesson-${L1}`, NOW);
    expect(t.post).not.toHaveBeenCalled();
  });

  it('still stops a recording that ran before the room came to Agora', async () => {
    const t = closer({ egress: 'EG_1' });
    await t.closer.close(lessonTarget(L1), NOW);
    expect(t.post.mock.calls.map(([url]) => url.split('/').pop())).toEqual(['StopEgress']);
  });
});
