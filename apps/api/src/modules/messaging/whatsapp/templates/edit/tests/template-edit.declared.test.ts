import type { TemplateEditInput } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { toTemplateView } from '@/modules/messaging/whatsapp/templates/catalog/template.mapper';
import { isRefusal, planEdit } from '@/modules/messaging/whatsapp/templates/edit/template-edit.plan';
import { templateRow } from '@/modules/messaging/whatsapp/whatsapp.fakes';

// lesson_join_link's row was seeded with {{1}} only (migration 182); the code now fills {{2}}, the
// lesson's weekday, date and time, so the editor takes the second variable and saves its name.

const now = new Date('2026-12-17T12:00:00Z');
const join = { type: 'url' as const, text: 'ادخل الحلقة', url: 'https://app.ayatalbayan.com/join/{{1}}' };
const seeded = templateRow({
  key: 'lesson_join_link',
  meta_name: 'lesson_join_link',
  status: 'approved',
  meta_id: '91',
  body_ar: 'رابط دخول حلقة {{1}}.',
  params: ['student_name'],
  buttons: [join],
});
const student = { name: 'student_name', sample: 'أحمد' };
const when = { name: 'lesson_when', sample: 'الخميس 17 ديسمبر 19:00' };
const edit = (body: string, params: TemplateEditInput['params']): TemplateEditInput => ({
  body,
  footer: null,
  params,
  buttons: [join],
});
const outcome = (row: typeof seeded, input: TemplateEditInput) => {
  const out = planEdit(row, input, now);
  return isRefusal(out) ? out.refused : out.after.params;
};

describe('lesson_join_link: the code declares {{1}} the student and {{2}} the lesson time', () => {
  it('the editor opens it with both variables, the time named lesson_when', () => {
    expect(toTemplateView(seeded).params).toEqual(['student_name', 'lesson_when']);
  });

  it('an edit that adds {{2}} is taken, and the row saves both names', () => {
    const body = 'رابط دخول حلقة {{1}} يوم {{2}}.';
    expect(outcome(seeded, edit(body, [student, { ...when, name: 'var_2' }])))
      .toEqual(['student_name', 'lesson_when']);
  });

  it('any other count is refused: the producer fills exactly two', () => {
    expect(outcome(seeded, edit('رابط دخول حلقة {{1}}.', [student]))).toBe('code_bound_variables');
    const three = edit('{{1}} {{2}} {{3}}', [student, when, { name: 'var_3', sample: 'س' }]);
    expect(outcome(seeded, three)).toBe('code_bound_variables');
  });

  it('other code-bound templates still keep their own row count', () => {
    const booking = templateRow({ status: 'approved', meta_id: '77' });
    const one = { ...edit('حلقة {{1}}', [student]), buttons: [] };
    expect(outcome(booking, one)).toBe('code_bound_variables');
    expect(toTemplateView(booking).params).toEqual(['student_names', 'lesson_when']);
  });
});
