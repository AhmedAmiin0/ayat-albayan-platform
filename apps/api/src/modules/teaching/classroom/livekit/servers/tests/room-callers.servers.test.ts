import { describe, expect, it, vi } from 'vitest';
import { CONFIG, LESSON_ID, OPEN } from '@/modules/teaching/classroom/classroom.fakes';
import { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import { RoomCloser } from '@/modules/teaching/classroom/max-duration/room-closer';
import {
  http,
  recordingQueries,
  S3,
} from '@/modules/teaching/classroom/moderation/moderation.fakes';
import { RecordingLifecycle } from '@/modules/teaching/classroom/recordings/recording.lifecycle';
import type { RecordingRepo } from '@/modules/teaching/classroom/recordings/recording.repo';
import { RecordingStarter } from '@/modules/teaching/classroom/recordings/recording.starter';
import { lessonTarget } from '@/modules/teaching/classroom/recordings/recording-target';
import { SUPABASE_STORAGE } from '@/modules/teaching/classroom/recordings/tests/recording.storage.fakes';
import { CLOUD_HOST, LOCAL_HOST, repoFake, serversOf } from './room-servers.fakes';

const ROOM = `lesson-${LESSON_ID}`;

/** The real API over two servers, one lesson's room on LiveKit Cloud with its recording running. */
const setup = (body: object = {}) => {
  const transport = http({ body });
  const { pins } = serversOf({ repo: repoFake({ server: 'cloud' }) });
  const api = new LivekitApi(CONFIG, transport, pins);
  const queries = recordingQueries();
  queries.runningEgress.mockResolvedValue('EG_1');
  /** Each call as «host method». */
  const calls = () =>
    transport.mock.calls.map(([url]) => {
      const { host, pathname } = new URL(url);
      return `${host} ${pathname.split('.').at(-1) ?? ''}`;
    });
  return { api, calls, queries, repo: queries as unknown as RecordingRepo };
};

describe('a lesson on LiveKit Cloud', () => {
  it('is found by the sweep, with the rooms of our server', async () => {
    const { api, repo, calls } = setup();
    await new RoomCloser(api, repo).list();
    expect(calls()).toEqual([
      `${LOCAL_HOST} RoomService/ListRooms`,
      `${CLOUD_HOST} RoomService/ListRooms`,
    ]);
  });

  it('is closed with its recording stopped where it runs', async () => {
    const { api, repo, calls } = setup();
    expect(await new RoomCloser(api, repo).close(lessonTarget(LESSON_ID), OPEN)).toBe(true);
    expect(calls()).toEqual([
      `${CLOUD_HOST} Egress/StopEgress`,
      `${CLOUD_HOST} RoomService/DeleteRoom`,
    ]);
  });

  it('is recorded there', async () => {
    const { api, repo, calls } = setup({ egress_id: 'EG_new' });
    const starter = new RecordingStarter(repo, api, S3, SUPABASE_STORAGE);
    expect(await starter.startFor(lessonTarget(LESSON_ID), OPEN)).toBe('started');
    expect(calls()).toEqual([
      `${CLOUD_HOST} RoomService/CreateRoom`,
      `${CLOUD_HOST} Egress/StartRoomCompositeEgress`,
    ]);
  });

  it('stops being recorded there once the last person left', async () => {
    const { api, repo, calls } = setup({ participants: [] });
    const starter = { startFor: vi.fn(), configured: true } as unknown as RecordingStarter;
    const life = new RecordingLifecycle(api, repo, starter);
    expect(await life.afterLeft({ room: ROOM, identity: 'guest-1' })).toBe('stopped');
    expect(calls()).toEqual([
      `${CLOUD_HOST} RoomService/ListParticipants`,
      `${CLOUD_HOST} Egress/StopEgress`,
    ]);
  });
});
