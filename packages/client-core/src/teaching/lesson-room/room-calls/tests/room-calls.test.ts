import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { lessonRoomCalls, studentLinkCalls } from '..';

const ID = '00000000-0000-4000-8000-000000000001';
const WINDOW = {
  state: 'open',
  opens_at: '2026-11-27T09:45:00.000Z',
  closes_at: '2026-11-27T12:00:00.000Z',
};

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('lessonRoomCalls (R-LES-01)', () => {
  it('opens the room by the lesson id and answers the window with its stamp', async () => {
    const opened = { ...WINDOW, room_opened_at: WINDOW.opens_at };
    const { client, request } = clientAnswering(opened);
    await expect(lessonRoomCalls(client).openRoom(ID)).resolves.toEqual(opened);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: `/lessons/${ID}/room/open` }),
    );
  });

  it('issues the student link and refuses an answer without a url', async () => {
    const url = { url: 'https://example.test/s/abc' };
    const { client, request } = clientAnswering(url);
    await expect(lessonRoomCalls(client).issueStudentLink(ID)).resolves.toEqual(url);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: `/students/${ID}/join-link` }),
    );
    const bad = clientAnswering({});
    await expect(lessonRoomCalls(bad.client).issueStudentLink(ID)).rejects.toThrow();
  });
});

describe('studentLinkCalls', () => {
  it('reads the page by its token, encoded in the path', async () => {
    const page = { first_name: 'ليلى', lesson: null };
    const { client, request } = clientAnswering(page);
    await expect(studentLinkCalls(client).view('a/b')).resolves.toEqual(page);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/public/student/a%2Fb' }),
    );
  });

  it('refuses a page whose lesson has an unknown window state', async () => {
    const lesson = { id: ID, starts_at: '', ends_at: '', teacher_name: 'مريم' };
    const page = { first_name: 'ليلى', lesson: { ...lesson, window: { ...WINDOW, state: 'x' } } };
    const { client } = clientAnswering(page);
    await expect(studentLinkCalls(client).view('t')).rejects.toThrow();
  });

  it('joins the open lesson by the token, with the name when one was typed', async () => {
    const join = { url: 'wss://x', token: 't', room: 'r', role: 'guest' };
    const { client, request } = clientAnswering(join);
    await expect(studentLinkCalls(client).join({ token: 'a/b', name: 'سارة' })).resolves.toEqual(
      join,
    );
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'POST',
        path: '/public/student/a%2Fb/join',
        body: { name: 'سارة' },
      }),
    );
    await studentLinkCalls(client).join({ token: 't' });
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({ method: 'POST', path: '/public/student/t/join', body: {} }),
    );
  });

  it('refuses a join answer without the room credentials', async () => {
    const { client } = clientAnswering({ url: 'wss://x' });
    await expect(studentLinkCalls(client).join({ token: 't' })).rejects.toThrow();
  });
});
