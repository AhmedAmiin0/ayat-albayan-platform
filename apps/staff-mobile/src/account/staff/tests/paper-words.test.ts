import { aPaper } from '@ab/shared/testing';
import { t } from '@ab/mobile-kit';
import { chipWords, paperName, paperNote } from '@/account/staff/paper-words';
import { IDENTITY, RESIDENCE } from '@/account/staff/testing/papers.fixture';

test('the row says the worst of the papers in words', () => {
  expect(chipWords({ state: 'complete' })).toBe(t.hr.papers.chip.complete);
  expect(chipWords({ state: 'missing', count: 1 })).toBe('تنقص ورقة واحدة');
  expect(chipWords({ state: 'missing', count: 3 })).toBe('تنقص 3 أوراق');
  expect(chipWords({ state: 'ended', kind: IDENTITY })).toBe('الهوية: انتهت المدة');
  expect(chipWords({ state: 'ending', kind: RESIDENCE, days_left: 12 })).toBe(
    'إقامة: يتبقى 12 يومًا',
  );
});

test('the last day itself is «today», not zero days', () => {
  expect(chipWords({ state: 'ending', kind: RESIDENCE, days_left: 0 })).toBe(
    'إقامة: اليوم آخر يوم',
  );
});

test('a paper has its own title, or its kind’s name', () => {
  expect(paperName(aPaper().titled('شهادة خبرة').build())).toBe('شهادة خبرة');
  expect(paperName(aPaper().build())).toBe('الهوية');
});

test('under the name: its last day, or for one that waits the day it was sent', () => {
  const zone = 'Asia/Riyadh';
  expect(paperNote(aPaper().until('2027-02-01', 20).build(), zone)).toBe(
    t.hr.phone.papers.lastDay.replace('{date}', '1 فبراير 2027'),
  );
  expect(paperNote(aPaper().waiting().build(), zone)).toBe(
    t.hr.phone.papers.sentOn.replace('{date}', '1 ديسمبر 2026'),
  );
  expect(paperNote(aPaper().build(), zone)).toBe(t.hr.phone.papers.noUntil);
});
