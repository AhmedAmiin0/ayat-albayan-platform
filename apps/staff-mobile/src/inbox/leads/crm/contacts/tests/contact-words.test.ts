import type { CrmBulkResult } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import {
  maskedPhone,
  nameOf,
  reachText,
  resultHead,
  skippedLines,
  stageWord,
  filterStageWord,
} from '@/inbox/leads/crm/contacts/contact-words';

const C = t.crm.contacts.common;
const A = 'c1000000-0000-4000-8000-000000000001';
const B = 'c1000000-0000-4000-8000-000000000002';

test('a number is masked: country code, first group, last group', () => {
  expect(maskedPhone('+966500000101')).toContain('+966 50 •••');
  expect(maskedPhone('+966500000101')).toContain('0101');
  expect(maskedPhone('+966500000101')).not.toContain('000 0');
});

test('a number with no known grouping is masked too, never shown whole', () => {
  expect(maskedPhone('+99912345678')).toContain('••• 5678');
  expect(maskedPhone('+99912345678')).not.toContain('1234');
});

test('reach: the number first, else @handle, else «بلا رقم بعد»', () => {
  const handle = { channel: 'instagram' as const, handle: 'name.123' };
  expect(reachText({ phones: ['+966500000101'], handles: [handle] })).toContain('•••');
  expect(reachText({ phones: [], handles: [handle] })).toContain('@name.123');
  expect(reachText({ phones: [], handles: [] })).toBe(C.noNumberYet);
});

test('no name reads «بلا اسم»', () => {
  expect(nameOf({ name: null })).toBe(C.noName);
  expect(nameOf({ name: 'أم يوسف' })).toBe('أم يوسف');
});

test('stages read as the lead or student status words', () => {
  expect(stageWord('lead:trial_booked')).toBe(t.enums.leadStatus.trial_booked);
  expect(stageWord('student:active')).toBe(t.enums.studentStatus.active);
});

test('a bulk answer: done and skipped counted, then each skipped person with the reason', () => {
  const names = new Map([[B, 'أبو ريان']]);
  const result: CrmBulkResult = {
    done: [A],
    skipped: [
      { id: B, reason: 'no_chat' },
      { id: A, reason: 'owned' },
    ],
  };
  expect(resultHead(result)).toBe(
    t.crm.contacts.phone.bulk.result.replace('{done}', '1').replace('{skipped}', '2'),
  );
  expect(skippedLines(result, names)).toEqual([
    `أبو ريان: ${t.crm.contacts.phone.skip.no_chat}`,
    `${C.noName}: ${C.skip.owned}`,
  ]);
  expect(skippedLines({ done: [A], skipped: [] }, names)).toEqual([]);
});

test('the stage filter names whose stage it is', () => {
  const P = t.crm.contacts.phone.filters;
  expect(filterStageWord('lead:new')).toBe(P.stageLead.replace('{stage}', t.enums.leadStatus.new));
  expect(filterStageWord('student:new')).toBe(
    P.stageStudent.replace('{stage}', t.enums.studentStatus.new),
  );
});
