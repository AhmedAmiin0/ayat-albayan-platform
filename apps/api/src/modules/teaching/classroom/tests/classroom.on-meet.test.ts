import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { readerOf } from '@/common/settings/settings.fakes';
import { ClassroomRepo } from '@/modules/teaching/classroom/classroom.repo';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';

// «أرسل رابط الحلقة» must not send a platform link for a lesson the family joins on Meet.
const MEET = 'https://meet.google.com/abc-defg-hij';

function onMeet(row: object | null, auto = false) {
  const { db } = fakeDb({ lessons: [{ data: row }] });
  const settings = readerOf(ClassroomSettings, { meeting_link_auto: auto });
  return new ClassroomRepo(db, settings).onMeet('l1');
}

describe('ClassroomRepo.onMeet', () => {
  it.each([
    ['a static teacher with a lesson link', 'static', MEET, false, true],
    ['a static teacher without a link', 'static', null, false, false],
    ['a platform teacher, even with a link', 'platform', MEET, false, false],
    ['no own mode while the academy switch is off', null, MEET, false, true],
    ['no own mode while the academy switch is on', null, MEET, true, false],
    ['a blank link', 'static', '  ', false, false],
  ])('%s', async (_label, mode, link, auto, expected) => {
    const row = { meeting_link: link, teacher: { meeting_mode: mode } };
    expect(await onMeet(row, auto)).toBe(expected);
  });

  it('a lesson that is gone is not on Meet (the 404 comes first)', async () => {
    expect(await onMeet(null)).toBe(false);
  });
});
