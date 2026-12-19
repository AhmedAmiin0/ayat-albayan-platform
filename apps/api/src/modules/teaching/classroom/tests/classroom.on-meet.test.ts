import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { readerOf } from '@/common/settings/settings.fakes';
import { ClassroomRepo } from '@/modules/teaching/classroom/classroom.repo';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';

// The send-link must not send a platform link for a lesson the family joins on Meet.
const MEET = 'https://meet.google.com/abc-defg-hij';

function onMeet(row: object | null, auto = false) {
  const { db } = fakeDb({ lessons: [{ data: row }] });
  const settings = readerOf(ClassroomSettings, { meeting_link_auto: auto });
  return new ClassroomRepo(db, settings).onMeet('l1');
}

describe('ClassroomRepo.onMeet', () => {
  it.each([
    { label: 'static mode with a lesson link', mode: 'static', link: MEET, auto: false, on: true },
    { label: 'static mode without a link', mode: 'static', link: null, auto: false, on: false },
    {
      label: 'platform mode, even with a link',
      mode: 'platform',
      link: MEET,
      auto: false,
      on: false,
    },
    { label: 'no mode, the academy switch off', mode: null, link: MEET, auto: false, on: true },
    { label: 'no mode, the academy switch on', mode: null, link: MEET, auto: true, on: false },
    { label: 'a blank link', mode: 'static', link: '  ', auto: false, on: false },
  ])('$label', async ({ mode, link, auto, on }) => {
    const row = { meeting_link: link, teacher: { meeting_mode: mode } };
    expect(await onMeet(row, auto)).toBe(on);
  });

  it('a lesson that is gone is not on Meet (the 404 comes first)', async () => {
    expect(await onMeet(null)).toBe(false);
  });
});
