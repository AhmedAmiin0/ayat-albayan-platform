import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { roomModerationApi } from '..';

const ROOM = '00000000-0000-4000-8000-000000000001';
const WHO = 'guest-0123456789ab';
const recording = {
  id: 'r1',
  status: 'done',
  started_at: '2026-11-16T17:00:00.000Z',
  ended_at: null,
  url: null,
};

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { api: roomModerationApi(client), request };
};

describe('roomModerationApi (R-CLS)', () => {
  it("reads a lesson's and a meeting's recordings", async () => {
    const { api, request } = clientAnswering([recording]);
    await expect(api.lessonRecordings(ROOM)).resolves.toEqual([recording]);
    await expect(api.meetingRecordings(ROOM)).resolves.toEqual([recording]);
    expect(request.mock.calls).toEqual([
      [expect.objectContaining({ path: `/lessons/${ROOM}/recordings` })],
      [expect.objectContaining({ path: `/meetings/${ROOM}/recordings` })],
    ]);
  });

  it('refuses a recording in an unknown state', async () => {
    const { api } = clientAnswering([{ ...recording, status: 'lost' }]);
    await expect(api.lessonRecordings(ROOM)).rejects.toThrow();
  });

  it('reads whether rooms are recorded', async () => {
    const { api, request } = clientAnswering({ configured: false });
    await expect(api.recordingStatus()).resolves.toEqual({ configured: false });
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ path: '/recordings/status' }));
  });

  it('mutes one source of someone in a meeting', async () => {
    const { api, request } = clientAnswering(undefined);
    await api.muteInMeeting({ meetingId: ROOM, identity: WHO, source: 'microphone' });
    const path = `/meetings/${ROOM}/participants/${WHO}/mute`;
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path, body: { source: 'microphone' } }),
    );
  });

  it("allows or stops one guest's screen share in a meeting", async () => {
    const { api, request } = clientAnswering(undefined);
    await api.shareInMeeting({ meetingId: ROOM, identity: WHO, allow: false });
    const path = `/meetings/${ROOM}/participants/${WHO}/share`;
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path, body: { allow: false } }),
    );
  });
});
