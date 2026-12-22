import { describe, expect, it } from 'vitest';
import { lessonRoomBookSchema, lessonBookSchema } from '../books.schemas';
import { lessonPageMarkSchema, savePageMarksSchema } from '../page-marks.schemas';

const ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const V = 'c'.repeat(64);
const AT = '2026-12-22T10:00:00.000Z';
const word = {
  id: ID,
  book_id: ID,
  book_version: V,
  page: 2,
  kind: 'mistake',
  verse: 12,
  half: 1,
  word: 3,
};
const save = (marks: unknown[]) => ({ idempotency_key: ID, student_id: ID, marks });

describe('typed book marks in the save and the report (docs/74 Phase 2)', () => {
  it('saves a word mark, with or without a letter and a note', () => {
    expect(savePageMarksSchema.safeParse(save([word])).success).toBe(true);
    const full = { ...word, letter: 2, note: 'أعد' };
    expect(savePageMarksSchema.parse(save([full])).marks[0]).toMatchObject({ letter: 2 });
  });

  it('refuses a mark that is both a spot and a word, and a highlighted word', () => {
    expect(savePageMarksSchema.safeParse(save([{ ...word, x: 0.5, y: 0.5 }])).success).toBe(false);
    const band = { ...word, kind: 'highlight', w: 0.5, h: 0.1, color: 'yellow' };
    expect(savePageMarksSchema.safeParse(save([band])).success).toBe(false);
  });

  it('still saves a ring exactly as before', () => {
    const ring = { id: ID, book_id: ID, book_version: V, page: 1, x: 0.1, y: 0.2, kind: 'tajweed' };
    expect(savePageMarksSchema.safeParse(save([ring])).success).toBe(true);
  });

  it('a stored word mark carries its verse, half and the word read from its version', () => {
    const stored = {
      student_id: ID,
      book_id: ID,
      book_title: 'تحفة الأطفال',
      page: 2,
      kind: 'mistake',
      note: null,
      verse: 12,
      half: 1,
      word_text: 'كَرِّرَنَّهْ',
      letter_text: null,
    };
    expect(lessonPageMarkSchema.safeParse(stored).success).toBe(true);
  });

  it('a room book and a library row name their kind, a PDF by default', () => {
    const room = { id: ID, title: 'نور البيان', version: V, page_count: 3, created_at: AT };
    expect(lessonRoomBookSchema.parse(room).kind).toBe('pdf');
    expect(lessonRoomBookSchema.parse({ ...room, kind: 'text' }).kind).toBe('text');
    const row = {
      ...room,
      kind: 'text',
      status: 'ready',
      failure_reason: null,
      audience: 'all_teachers',
      owner_teacher_id: null,
      teacher_ids: [],
      enabled: false,
      updated_at: AT,
    };
    expect(lessonBookSchema.safeParse(row).success).toBe(true);
  });
});
