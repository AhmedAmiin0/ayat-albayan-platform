import { describe, expect, it } from 'vitest';
import { aPaper, aPaperKind } from '../../../../testing';
import {
  myPaperRoutes,
  staffPaperCreateSchema,
  staffPaperKindCreateSchema,
  staffPaperKindPatchSchema,
  staffPaperKindRoutes,
  staffPaperKindSchema,
  staffPaperRoutes,
  staffPaperSchema,
  staffPaperUploadSchema,
} from '..';

const ID = 'e1111111-1111-4111-8111-111111111111';
const lines = (routes: object) =>
  Object.values(routes).map((r) => `${r.method} ${r.path} ${(r.permissions ?? ['-']).join('|')}`);

describe('the paper routes (docs/81-hr-plan, wave 1 routes)', () => {
  it("opens somebody's papers only with staff.papers", () => {
    expect(lines(staffPaperRoutes)).toEqual([
      'GET /hr/staff/:id/papers staff.papers',
      'POST /hr/staff/:id/papers/upload-url staff.papers',
      'POST /hr/staff/:id/papers staff.papers',
      'DELETE /hr/staff/:id/papers/:paperId staff.papers',
      'POST /hr/staff/:id/papers/:paperId/open staff.papers',
    ]);
  });

  it('needs no right for the own papers, and offers no way to delete one', () => {
    expect(lines(myPaperRoutes)).toEqual([
      'GET /hr/me/papers -',
      'POST /hr/me/papers/upload-url -',
      'POST /hr/me/papers -',
      'POST /hr/me/papers/:paperId/open -',
    ]);
  });

  it('leaves the kinds to who may change the settings', () => {
    expect(lines(staffPaperKindRoutes)).toEqual([
      'GET /hr/paper-kinds staff.read|staff.papers',
      'POST /hr/paper-kinds settings.write',
      'PATCH /hr/paper-kinds/:id settings.write',
    ]);
  });
});

describe('a paper', () => {
  it('never carries where its file is stored', () => {
    const paper = aPaper().until('2027-01-03', 12).build();
    expect(staffPaperSchema.parse({ ...paper, path: 'x/y.pdf', sha256: 'ab' })).toEqual(paper);
  });

  it('is a picture or a PDF of up to 10 MB', () => {
    const upload = (body: object) =>
      staffPaperUploadSchema.safeParse({ mime: 'application/pdf', size: 1, ...body });
    expect(upload({}).success).toBe(true);
    expect(upload({ size: 10_485_760 }).success).toBe(true);
    expect(upload({ size: 10_485_761 }).error?.issues[0]?.message).toBe('paper_too_large');
    expect(upload({ mime: 'image/gif' }).error?.issues[0]?.message).toBe('paper_type');
  });

  it('may have no last day, said out loud', () => {
    const paper = { kind_id: ID, path: 'x/y.pdf' };
    expect(staffPaperCreateSchema.safeParse({ ...paper, valid_until: null }).success).toBe(true);
    expect(staffPaperCreateSchema.safeParse(paper).success).toBe(false);
  });
});

describe('a kind of paper', () => {
  const kind = { name: 'إقامة', audience: 'abroad', required: true, keep_months: null };
  const remind = (remind_days: number[]) =>
    staffPaperKindCreateSchema.safeParse({ ...kind, remind_days });

  it('keeps its reminders once each, the longest first', () => {
    expect(remind([30, 60, 30]).data?.remind_days).toEqual([60, 30]);
    expect(remind([]).data?.remind_days).toEqual([]);
  });

  it('takes five reminders of up to a year', () => {
    expect(remind([1, 2, 3, 4, 365]).success).toBe(true);
    expect(remind([1, 2, 3, 4, 5, 6]).success).toBe(false);
    expect(remind([366]).success).toBe(false);
  });

  it('answers as built, and changes one field at a time', () => {
    const row = aPaperKind('residence').build();
    expect(staffPaperKindSchema.parse(row)).toEqual(row);
    expect(staffPaperKindPatchSchema.parse({ active: false })).toEqual({ active: false });
    expect(staffPaperKindPatchSchema.safeParse({}).success).toBe(false);
  });
});
