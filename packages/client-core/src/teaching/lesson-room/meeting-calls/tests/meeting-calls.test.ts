import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { meetingCalls, publicMeetingCalls } from '..';

const ID = '00000000-0000-4000-8000-000000000001';
const TOKEN = 'a/b';
const join = { url: 'wss://rooms.example', token: 't', room: `meeting-${ID}`, role: 'admin' };
const created = { id: ID, url: 'https://app.example/m/x' };

describe('meetingCalls (R-MEET-01/02)', () => {
  it('creates a meeting with its body and reads the created link', async () => {
    const api = answeringCall({ ...created, invitees: [], replayed: false });
    const r = await meetingCalls(api.call).create({ title: 'تنسيق' });
    expect(r.replayed).toBe(false);
    const body = { title: 'تنسيق' };
    expect(api.writes()).toEqual([{ method: 'POST', path: '/meetings', body }]);
  });

  it('lists the meetings and refuses a row in an unknown state', async () => {
    const api = answeringCall([{ id: ID, state: 'live' }]);
    await expect(meetingCalls(api.call).list()).rejects.toThrow();
    expect(api.reads()).toEqual([{ method: 'GET', path: '/meetings' }]);
  });

  it('ends, renews the link and joins by the meeting id', async () => {
    const api = answeringCall(undefined);
    await meetingCalls(api.call).end(ID);
    api.answer('POST', `/meetings/${ID}/link`, created);
    await expect(meetingCalls(api.call).newLink(ID)).resolves.toEqual(created);
    api.answer('POST', `/meetings/${ID}/join`, join);
    await expect(meetingCalls(api.call).join(ID)).resolves.toEqual(join);
    expect(api.writes()).toEqual([
      { method: 'POST', path: `/meetings/${ID}/end` },
      { method: 'POST', path: `/meetings/${ID}/link` },
      { method: 'POST', path: `/meetings/${ID}/join` },
    ]);
  });

  it('finds the meeting behind a link and removes someone, both escaped', async () => {
    const api = answeringCall({ id: ID });
    await expect(meetingCalls(api.call).byLink(TOKEN)).resolves.toEqual({ id: ID });
    expect(api.requests()).toEqual([{ method: 'GET', path: '/meetings/by-link/a%2Fb' }]);
    const removed = answeringCall(undefined);
    await meetingCalls(removed.call).remove({
      meetingId: ID,
      identity: 'guest-0123456789ab',
    });
    const path = `/meetings/${ID}/participants/guest-0123456789ab/remove`;
    expect(removed.writes()).toEqual([{ method: 'POST', path }]);
  });
});

describe('publicMeetingCalls', () => {
  it('reads the guest page and joins as a guest by the link token', async () => {
    const page = { title: 'اجتماع', state: 'open', starts_at: null, opens_at: null };
    const api = answeringCall(page);
    await expect(publicMeetingCalls(api.call).view(TOKEN)).resolves.toEqual(page);
    api.answer('POST', '/public/meetings/a%2Fb/join', { ...join, role: 'guest' });
    await publicMeetingCalls(api.call).join({ linkToken: TOKEN, name: 'ضيف' });
    expect(api.requests()).toEqual([
      { method: 'GET', path: '/public/meetings/a%2Fb' },
      { method: 'POST', path: '/public/meetings/a%2Fb/join', body: { name: 'ضيف' } },
    ]);
  });

  it('refuses a join answer with an unknown role', async () => {
    const api = answeringCall({ ...join, role: 'owner' });
    await expect(
      publicMeetingCalls(api.call).join({ linkToken: TOKEN, name: 'ضيف' }),
    ).rejects.toThrow();
  });
});
