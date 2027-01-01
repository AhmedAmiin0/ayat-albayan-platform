import { describe, expect, it } from 'vitest';
import { GUARDIAN_PHONE, listRow, NOW, publicContext, STUDENT_ID, TEACHER_ID } from './feedback.fakes';
import { answerOf, peopleOf, toFormView, toRowView, toSummary, toTeacherRowView } from './feedback.mapper';

const people = peopleOf(
  [{ id: STUDENT_ID, code: 'AB-0183', name: 'سهيلة' }],
  [{ id: TEACHER_ID, display_name_ar: 'أبرار' }],
);

describe('feedback mapper', () => {
  it('the admin row carries the family phone and the teacher', () => {
    const v = toRowView(listRow(), people);
    expect(v).toMatchObject({
      student: { id: STUDENT_ID, code: 'AB-0183', name: 'سهيلة' },
      teacher: { id: TEACHER_ID, name: 'أبرار' },
      rating: 5,
      recommend: 'yes',
      contact_phone: '+966509999999',
    });
  });

  it('a teacher keeps the student name, but never the phone, the guardian or the link hash', () => {
    const v = toTeacherRowView(listRow(), people);
    expect(v.student.name).toBe('سهيلة');
    expect(Object.keys(v)).not.toContain('contact_phone');
    expect(Object.keys(v)).not.toContain('guardian_id');
    expect(Object.keys(v)).not.toContain('token_hash');
    expect(Object.keys(v)).not.toContain('teacher');
  });

  it('a number the family typed into the note is masked for the teacher, whole for the admin', () => {
    const row = listRow({ note: 'ممتازة، رقمي 0100 000 0123' });
    expect(toTeacherRowView(row, people).note).toBe('ممتازة، رقمي •••');
    expect(toRowView(row, people).note).toBe('ممتازة، رقمي 0100 000 0123');
    expect(toTeacherRowView(listRow({ note: null }), people).note).toBeNull();
  });

  it('a meeting link in the note stays whole, a phone link loses its number', () => {
    const note = 'نكمل على https://zoom.us/j/81234567890?pwd=abc';
    expect(toTeacherRowView(listRow({ note }), people).note).toBe(note);
    const chat = listRow({ note: 'https://wa.me/201000000123' });
    expect(toTeacherRowView(chat, people).note).toBe('https://wa.me/•••');
  });

  it('the public form view never carries the number, only its last two digits', () => {
    expect(toFormView(publicContext())).toEqual({
      teacherName: 'أبرار',
      kind: 'subscription',
      contactPhone: '',
      contactPhoneMasked: '••••67',
      alreadySubmitted: false,
    });
    expect(toFormView(publicContext({ submitted_at: NOW.toISOString(), contact_phone: '+20100000000' }))).toMatchObject({
      contactPhone: '',
      contactPhoneMasked: '••••00',
      alreadySubmitted: true,
    });
  });

  it('no stored number: nothing is said about one', () => {
    const view = toFormView({ ...publicContext(), guardianPhone: '' });
    expect(view).not.toHaveProperty('contactPhoneMasked');
    expect(view.contactPhone).toBe('');
  });

  it('an answer without a typed phone keeps the number the link went to', () => {
    const ctx = publicContext();
    expect(answerOf({ rating: 4, recommend: 'maybe' }, ctx, NOW)).toEqual({
      rating: 4,
      recommend: 'maybe',
      note: null,
      contact_phone: GUARDIAN_PHONE,
      submitted_at: NOW.toISOString(),
    });
    expect(answerOf({ rating: 5, recommend: 'yes', note: 'شكرًا', contactPhone: '+20100000000' }, ctx, NOW)).toMatchObject({
      note: 'شكرًا',
      contact_phone: '+20100000000',
    });
  });

  it('summary names the teacher', () => {
    expect(toSummary({ teacher_id: TEACHER_ID, avg_rating: 4.5, n: 2, recommend_yes_pct: 50 }, people)).toEqual({
      teacher: { id: TEACHER_ID, name: 'أبرار' },
      avg_rating: 4.5,
      n: 2,
      recommend_yes_pct: 50,
    });
  });
});
