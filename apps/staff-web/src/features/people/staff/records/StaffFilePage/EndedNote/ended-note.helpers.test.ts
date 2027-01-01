import { aStaffMember } from '@ab/shared/testing';
import { expect, test } from 'vitest';
import { t } from '@ab/web-kit';
import { endedText } from './ended-note.helpers';

const FILE = aStaffMember().file();
const LAST_DAY = t.hr.file.ending.ended.replace('{day}', '31 ديسمبر 2026');

test.each([
  ['somebody who works', { ended_on: null, end_kind: null }, null],
  ['an end without a reason', { ended_on: '2026-12-31', end_kind: null }, LAST_DAY],
  [
    'an end with its reason',
    { ended_on: '2026-12-31', end_kind: 'resigned' as const },
    `${LAST_DAY} · ${t.hr.staff.endKinds.resigned}`,
  ],
])('%s', (_who, end, text) => {
  expect(endedText({ ...FILE, ...end })).toBe(text);
});
