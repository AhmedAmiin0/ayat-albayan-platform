import { describe, expect, it } from 'vitest';
import { aPaper, aPaperKind, routeLines } from '../../../../testing';
import {
  myPaperCreateSchema,
  myPaperRoutes,
  paperKindName,
  staffPaperAcceptSchema,
  staffPaperCreateSchema,
  staffPaperKindCreateSchema,
  staffPaperKindPatchSchema,
  staffPaperKindRoutes,
  staffPaperKindSchema,
  staffPaperRoutes,
  staffPaperSchema,
  staffPapersSchema,
  staffPaperUploadSchema,
} from '..';

const ID = 'e1111111-1111-4111-8111-111111111111';

describe('the paper routes (docs/81-hr-plan, wave 1 routes)', () => {
  it("opens somebody's papers only with staff.papers", () => {
    expect(routeLines(staffPaperRoutes)).toEqual([
      'GET /hr/staff/:id/papers staff.papers',
      'POST /hr/staff/:id/papers/upload-url staff.papers',
      'POST /hr/staff/:id/papers staff.papers',
      'POST /hr/staff/:id/papers/:paperId/accept staff.papers',
      'DELETE /hr/staff/:id/papers/:paperId staff.papers',
      'POST /hr/staff/:id/papers/:paperId/open staff.papers',
    ]);
  });

  it('needs no right for the own papers, and offers no way to delete one', () => {
    expect(routeLines(myPaperRoutes)).toEqual([
      'GET /hr/me/papers -',
      'POST /hr/me/papers/upload-url -',
      'POST /hr/me/papers -',
      'POST /hr/me/papers/:paperId/open -',
    ]);
  });

  it('leaves the kinds to who may change the settings', () => {
    expect(routeLines(staffPaperKindRoutes)).toEqual([
      'GET /hr/paper-kinds staff.read|staff.papers|settings.read',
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

  it('tells the office whether a copy stays on Google Drive, and the person nothing of it', () => {
    const [here, copied, own] = [aPaper(), aPaper().backedUp(), aPaper().own()].map((paper) =>
      staffPaperSchema.parse(paper.build()),
    );
    expect([here?.backed_up, copied?.backed_up]).toEqual([false, true]);
    expect(own).not.toHaveProperty('backed_up');
    expect(staffPaperSchema.safeParse({ ...copied, backed_up: null }).success).toBe(false);
  });

  it('is a picture or a PDF of up to 10 MB', () => {
    const upload = (body: object) =>
      staffPaperUploadSchema.safeParse({ mime: 'application/pdf', size: 1, ...body });
    expect(upload({}).success).toBe(true);
    expect(upload({ size: 10_485_760 }).success).toBe(true);
    expect(upload({ size: 10_485_761 }).error?.issues[0]?.message).toBe('paper_too_large');
    expect(upload({ mime: 'image/gif' }).error?.issues[0]?.message).toBe('paper_type');
  });

  it('may have a title, a last day and an older paper it replaces', () => {
    const paper = { kind_id: ID, path: 'x/y.pdf' };
    expect(staffPaperCreateSchema.parse(paper)).toEqual(paper);
    const full = { ...paper, title: ' سند حفص ', valid_until: '2027-01-03', replaces: ID };
    expect(staffPaperCreateSchema.parse(full)).toEqual({ ...full, title: 'سند حفص' });
    expect(staffPaperCreateSchema.safeParse({ ...paper, title: 'ا'.repeat(81) }).success).toBe(
      false,
    );
  });

  it("a contract's takes its last day from the contract", () => {
    const paper = { kind_id: ID, path: 'x/y.pdf', contract_id: ID };
    expect(staffPaperCreateSchema.safeParse(paper).success).toBe(true);
    const dated = staffPaperCreateSchema.safeParse({ ...paper, valid_until: '2027-01-03' });
    expect(dated.error?.issues[0]?.message).toBe('paper_contract_day');
  });

  it('sent by the person replaces nothing and belongs to no contract', () => {
    const sent = { kind_id: ID, path: 'x/y.pdf', valid_until: '2027-01-03' };
    expect(myPaperCreateSchema.parse({ ...sent, replaces: ID, contract_id: ID })).toEqual(sent);
  });

  it('is accepted as sent, or with another last day and the one it replaces', () => {
    expect(staffPaperAcceptSchema.parse({})).toEqual({});
    const body = { valid_until: null, replaces: ID };
    expect(staffPaperAcceptSchema.parse(body)).toEqual(body);
  });

  it('lists the papers and, for each kind the person may be asked for, whether it is missing', () => {
    const { id, key, name_ar, name_en } = aPaperKind('residence').build();
    const kinds = [{ id, key, name_ar, name_en, missing: true }];
    const answer = { papers: [aPaper().waiting().titled('سند حفص').build()], kinds };
    expect(staffPapersSchema.parse(answer)).toEqual(answer);
  });
});

describe('a kind of paper', () => {
  const kind = {
    name_ar: 'إقامة',
    name_en: null,
    audience: 'abroad',
    required: true,
    keep_months: null,
  };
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

  it('is named in Arabic wherever nobody typed an English name', () => {
    const named = { name_ar: 'إقامة', name_en: 'Residence' };
    expect([paperKindName(named, 'ar'), paperKindName(named, 'en')]).toEqual([
      'إقامة',
      'Residence',
    ]);
    expect(paperKindName({ ...named, name_en: null }, 'en')).toBe('إقامة');
  });
});
