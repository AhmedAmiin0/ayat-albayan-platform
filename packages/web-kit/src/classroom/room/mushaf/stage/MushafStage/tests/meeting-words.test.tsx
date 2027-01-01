import { LESSON_ROOM, MEETING_ROOM } from '@ab/client-core/books/testing';
import type { JoinRole, RoomTarget } from '@ab/schedule';
import en from '@ab/shared/i18n/en.json';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { openBookRoom } from '@ab/web-kit/classroom/room/books/testing/book-room.fixture';
import { mushafFrom, TEACHER } from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-room.fixture';
import { drawn, stage, word } from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-stage.fixture';

const M = t.mushaf.meeting;
const LESSON_WORDS = /المعلم|الطالب|الطلاب|الحلقة|تقرير/;

/** The shared mushaf with one mark, a leader's pointer and the guests allowed to point. */
async function shared(role: JoinRole, target: RoomTarget = MEETING_ROOM) {
  const { client } = openBookRoom({ role, target });
  const say = mushafFrom(client, TEACHER);
  say({ t: 'open', on: true, p: 1 });
  await screen.findByTestId('mushaf-stage');
  await drawn();
  say({ t: 'perm', student: true });
  say({ t: 'mark', w: '1:2:3', k: 'mistake' });
  say({ t: 'point', w: '1:1:1' });
  await waitFor(() => expect(word('1:1:1').dataset.pointed).toBe('teacher'));
  return say;
}

const spoken = (): string =>
  [...stage().querySelectorAll('[aria-label]')].map((el) => el.getAttribute('aria-label')).join();

describe('the shared mushaf in a meeting: no lesson, teacher, student or report (docs/82 §3)', () => {
  it.each(['teacher', 'admin', 'guest', 'guardian', 'assistant'] as const)(
    'for the role %s',
    async (role) => {
      await shared(role);
      expect(stage().textContent).not.toMatch(LESSON_WORDS);
      expect(spoken()).not.toMatch(LESSON_WORDS);
    },
  );

  it('the leader reads who sees the page, who may point and whose marks these are', async () => {
    await shared('teacher');
    const here = within(stage());
    expect(here.getByText(M.share.note)).toBeTruthy();
    expect(here.getByRole('heading', { name: M.tools.title })).toBeTruthy();
    expect(here.getByRole('group', { name: M.tools.title })).toBeTruthy();
    expect(here.getByRole('heading', { name: M.perms.title })).toBeTruthy();
    expect(here.getByRole('switch', { name: M.perms.student })).toBeTruthy();
    expect(here.getByRole('heading', { name: M.marks.title.replace('{count}', '١') })).toBeTruthy();
  });

  it('a guest follows the shown page, and browses on their own', async () => {
    await shared('guest');
    const here = within(stage());
    expect(here.getByText(M.studentHint)).toBeTruthy();
    expect(here.getByRole('region', { name: M.tools.title })).toBeTruthy();
    const banner = here.getByTestId('mushaf-follow-me');
    expect(banner.textContent).toBe(M.follow.following);
    fireEvent.click(banner);
    expect(banner.textContent).toBe(M.follow.browsing);
  });

  it('whoever watches is promised no report; the mark is said without a teacher', async () => {
    await shared('guardian');
    expect(within(stage()).getByText(M.watch.note)).toBeTruthy();
    expect(screen.getByTestId('mushaf-watch-status').textContent).toBe(
      'علامة على «رَبِّ»: خطأ في الحفظ',
    );
  });

  it('a pointer carries the meeting’s names, seen and spoken', async () => {
    await shared('guardian');
    expect(within(stage()).getByText(M.pointer.teacher)).toBeTruthy();
    expect(word('1:1:1').getAttribute('aria-label')).toContain(M.pointer.teacher);
  });

  it('the English words name none of them either', () => {
    const words = JSON.stringify(Object.values(en.mushaf.meeting).map((x) => Object.values(x)));
    expect(words).not.toMatch(/lesson|teach|student|report/i);
  });

  it('a lesson keeps its words', async () => {
    await shared('teacher', LESSON_ROOM);
    const here = within(stage());
    expect(here.getByText(t.mushaf.share.note)).toBeTruthy();
    expect(here.getByRole('heading', { name: t.mushaf.perms.title })).toBeTruthy();
    const title = t.mushaf.marks.title.replace('{count}', '١');
    expect(here.getByRole('heading', { name: title })).toBeTruthy();
    expect(here.getByText(t.mushaf.pointer.teacher)).toBeTruthy();
  });
});
