import { counted } from '@ab/core';
import { STAND_IN_ERRORS } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import ar from '../../../../i18n/ar.json' with { type: 'json' };
import en from '../../../../i18n/en.json' with { type: 'json' };
import { LEAVE_CHOICES } from '../../../schedule/stand-in';
import {
  CONTRACT_KINDS,
  CONTRACT_PAID_BY,
  CONTRACT_STATES,
  PAPER_AUDIENCES,
  STAFF_END_KINDS,
  STAFF_ERRORS,
  STAFF_IMPORT_SKIPS,
  STAFF_LIST_STATES,
  STAFF_OPEN_ITEMS,
  STAFF_PAPER_ERRORS,
  STAFF_PAPER_STATES,
  WORK_KINDS,
} from '..';

const textsOf = ({ hr }: typeof ar | typeof en) =>
  [
    [hr.staff.workKinds, WORK_KINDS],
    [hr.staff.contractKinds, CONTRACT_KINDS],
    [hr.staff.paidBy, CONTRACT_PAID_BY],
    [hr.staff.contractStates, CONTRACT_STATES],
    [hr.staff.endKinds, STAFF_END_KINDS],
    [hr.staff.openItems, STAFF_OPEN_ITEMS],
    [hr.staff.listStates, STAFF_LIST_STATES],
    [hr.staff.importSkips, STAFF_IMPORT_SKIPS],
    [hr.staff.errors, STAFF_ERRORS],
    [hr.papers.audiences, PAPER_AUDIENCES],
    [hr.papers.states, STAFF_PAPER_STATES],
    [hr.papers.errors, STAFF_PAPER_ERRORS],
    [hr.standIn.choices, LEAVE_CHOICES],
    [hr.standIn.told, LEAVE_CHOICES],
    [hr.standIn.errors, STAND_IN_ERRORS],
  ] as const;

describe('the words of the staff file, its papers and stand-ins', () => {
  it.each([
    ['ar', ar],
    ['en', en],
  ])('names every value once and nothing else (%s)', (_language, texts) => {
    for (const [labels, values] of textsOf(texts)) {
      expect(Object.keys(labels).sort()).toEqual([...values].sort());
    }
  });

  it('counts the missing papers and the days left as Arabic does', () => {
    const { missing, endsIn } = ar.hr.papers.chip;
    const days = (n: number) => counted(endsIn, n).replace('{kind}', 'إقامة');
    expect([1, 2, 5, 11].map((n) => counted(missing, n))).toEqual([
      'تنقص ورقة واحدة',
      'تنقص ورقتان',
      'تنقص 5 أوراق',
      'تنقص 11 ورقة',
    ]);
    expect([1, 2, 7, 20].map(days)).toEqual([
      'إقامة: يتبقى يوم واحد',
      'إقامة: يتبقى يومان',
      'إقامة: تتبقى 7 أيام',
      'إقامة: يتبقى 20 يومًا',
    ]);
  });
});
