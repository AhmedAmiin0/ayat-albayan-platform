import { BOOK_ID, MEETING_ROOM, VERSION } from '@ab/client-core/books/testing';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { JoinRole } from '@ab/schedule';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  bookFrom,
  bookSent,
  openBookRoom,
} from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';
import { tile, type FakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';

const TEACHER = { identity: 'teacher-1', role: 'teacher' } as const;
const ALI = tile({ key: 'ali', name: 'علي', role: 'guest' });
const UMM = tile({ key: 'umm', name: 'أم علي', role: 'guardian' });
const SARA = tile({ key: 'sara', name: 'سارة', role: 'guest' });
const ADMIN = tile({ key: 'admin-2', name: 'المدير', role: 'admin' });

const permOf = (name: string): string => `${t.bookRoom.perm}، ${name}`;
const groupPermOf = (name: string): string => `${t.bookRoom.perm}، ${t.bookRoom.permAll}، ${name}`;

function seat(client: FakeClient, role: JoinRole, others: (typeof ALI)[]) {
  const me = tile({ key: 'me-1', isLocal: true, role });
  act(() => client.push({ tiles: [me, ...others] }));
}

async function openBook(client: FakeClient) {
  act(() => bookFrom(client, TEACHER)({ t: 'open', b: BOOK_ID, v: VERSION, p: 1 }));
  await screen.findByTestId('book-stage');
}

function peopleSheet(): HTMLElement {
  fireEvent.click(screen.getByRole('button', { name: t.classroom.people }));
  return screen.getByRole('dialog', { name: t.classroom.people });
}

const switchesIn = (sheet: HTMLElement) => within(sheet).queryAllByTestId('book-perm-row');

describe('«المشاركون»: the shared book switch «التظليل على الصفحة» (docs/78 part 1)', () => {
  it('a leader with a book open sees it on a guest and a guardian row, not on staff', async () => {
    const { client } = openBookRoom({ role: 'teacher' });
    seat(client, 'teacher', [ALI, UMM, ADMIN]);
    await openBook(client);
    const sheet = peopleSheet();
    expect(within(sheet).getByRole('switch', { name: groupPermOf(ALI.name) })).toBeTruthy();
    expect(within(sheet).getByRole('switch', { name: groupPermOf(UMM.name) })).toBeTruthy();
    expect(switchesIn(sheet)).toHaveLength(2);
  });

  it('turning it on sends one perm for the lesson, and every row shows it on', async () => {
    const { client } = openBookRoom({ role: 'admin' });
    seat(client, 'admin', [ALI, SARA]);
    await openBook(client);
    const sheet = peopleSheet();
    fireEvent.click(within(sheet).getByRole('switch', { name: groupPermOf(ALI.name) }));
    expect(bookSent(client).filter((m) => m?.t === 'perm')).toEqual([{ t: 'perm', student: true }]);
    expect(switchesIn(sheet).map((x) => x.getAttribute('aria-checked'))).toEqual(['true', 'true']);
  });

  it('a group lesson says «لكل الطلاب» on each row; one student needs no hint', async () => {
    const { client } = openBookRoom({ role: 'teacher' });
    seat(client, 'teacher', [ALI]);
    await openBook(client);
    const sheet = peopleSheet();
    expect(within(sheet).getByRole('switch', { name: permOf(ALI.name) })).toBeTruthy();
    expect(within(sheet).queryByText(t.bookRoom.permAll)).toBeNull();
    seat(client, 'teacher', [ALI, SARA]);
    expect(within(sheet).getAllByText(t.bookRoom.permAll)).toHaveLength(2);
  });

  it('a meeting has guests, not students: «لكل الضيوف», seen and spoken', async () => {
    const { client } = openBookRoom({ role: 'admin', target: MEETING_ROOM });
    seat(client, 'admin', [ALI, SARA]);
    await openBook(client);
    const sheet = peopleSheet();
    expect(within(sheet).getAllByText(t.bookRoom.permAllMeeting)).toHaveLength(2);
    const name = `${t.bookRoom.perm}، ${t.bookRoom.permAllMeeting}، ${ALI.name}`;
    expect(within(sheet).getByRole('switch', { name })).toBeTruthy();
    expect(within(sheet).queryByText(t.bookRoom.permAll)).toBeNull();
  });

  it('no book on the stage: no switch', () => {
    const { client } = openBookRoom({ role: 'teacher' });
    seat(client, 'teacher', [ALI, UMM]);
    expect(switchesIn(peopleSheet())).toHaveLength(0);
  });

  it('a student never sees it, even with a book open', async () => {
    const { client } = openBookRoom({ role: 'guest' });
    seat(client, 'guest', [ALI, UMM]);
    await openBook(client);
    expect(switchesIn(peopleSheet())).toHaveLength(0);
  });
});
