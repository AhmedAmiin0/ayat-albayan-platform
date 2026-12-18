import { describe, expect, it } from 'vitest';
import { bookPagesRequestSchema } from '../book-pages.schemas';
import {
  BOOK_MAX_MB_CEILING,
  bookAssignSchema,
  bookPatchSchema,
  bookUploadStartSchema,
} from '../books.schemas';
import { savePageMarksSchema } from '../page-marks.schemas';

const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const V = 'b'.repeat(64);
const MiB = 1024 * 1024;

describe('lesson book contracts (docs/74)', () => {
  it('an upload names its sha256 version and stays within the ceiling', () => {
    const cap = BOOK_MAX_MB_CEILING * MiB;
    expect(bookUploadStartSchema.safeParse({ title: 'نور البيان', version: V, size: cap }).success).toBe(true);
    expect(bookUploadStartSchema.safeParse({ title: 'x', version: V, size: cap + 1 }).success).toBe(false);
    expect(bookUploadStartSchema.safeParse({ title: 'x', version: 'ABC', size: 10 }).success).toBe(false);
    expect(bookUploadStartSchema.safeParse({ title: '  ', version: V, size: 10 }).success).toBe(false);
  });

  it('«chosen» needs a teacher; all_teachers may name none; owner is never assigned', () => {
    expect(bookAssignSchema.safeParse({ audience: 'chosen', teacher_ids: [] }).success).toBe(false);
    expect(bookAssignSchema.safeParse({ audience: 'chosen', teacher_ids: [ID] }).success).toBe(true);
    expect(bookAssignSchema.safeParse({ audience: 'all_teachers', teacher_ids: [] }).success).toBe(true);
    expect(bookAssignSchema.safeParse({ audience: 'owner', teacher_ids: [ID] }).success).toBe(false);
  });

  it('a patch changes at least one field', () => {
    expect(bookPatchSchema.safeParse({}).success).toBe(false);
    expect(bookPatchSchema.safeParse({ enabled: false }).success).toBe(true);
  });

  it('one pages call signs at most five pages, in order', () => {
    const ask = (from: number, to: number) =>
      bookPagesRequestSchema.safeParse({ room_token: 't', from, to }).success;
    expect([ask(1, 5), ask(1, 6), ask(4, 3), ask(7, 7)]).toEqual([true, false, false, true]);
  });

  it('a marks batch holds 1 to 500 marks with notes of at most 200 characters', () => {
    const mark = { id: ID, book_id: ID, book_version: V, page: 1, x: 0.5, y: 0.5, kind: 'note' };
    const body = (marks: unknown[]) =>
      savePageMarksSchema.safeParse({ idempotency_key: ID, student_id: ID, marks }).success;
    expect(body([])).toBe(false);
    expect(body([{ ...mark, note: 'ممتاز' }])).toBe(true);
    expect(body([{ ...mark, note: 'x'.repeat(201) }])).toBe(false);
    expect(body(Array.from({ length: 501 }, () => mark))).toBe(false);
  });
});
