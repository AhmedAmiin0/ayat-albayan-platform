import { BOOK_ID, VERSION } from '@ab/client-core/books/testing';
import { act, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { bookFrom, openBookRoom } from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';

const TEACHER = { identity: 'teacher-1', role: 'teacher' } as const;

// A student who joined from a link has no lesson card: the room's own name says which lesson.
describe('a student who joined from a link', () => {
  it('reads the shared page through the lesson of the room', async () => {
    const { client, api } = openBookRoom({ role: 'guest', books: { lessonId: null } });
    act(() => bookFrom(client, TEACHER)({ t: 'open', b: BOOK_ID, v: VERSION, p: 2 }));
    expect(await screen.findByTestId('book-page-image')).toBeTruthy();
    expect(api.writes().some((w) => w.path.endsWith(`/books/${BOOK_ID}/pages`))).toBe(true);
  });
});
