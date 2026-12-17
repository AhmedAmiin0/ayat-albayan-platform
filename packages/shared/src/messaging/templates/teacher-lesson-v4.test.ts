import { describe, expect, it } from 'vitest';
import { crmTemplateName } from '../chat/crm-names';
import { TEACHER_LESSON_V4 } from './teacher-lesson-v4';
import { templateCreateSchema } from './template-create';
import { isLessonTimed, TEMPLATE_KEYS } from './templates';

const urls = (row: typeof TEACHER_LESSON_V4) =>
  row.buttons.map((b) => (b.type === 'url' ? b.url : ''));

describe('teacher_lesson_v4: Google Meet and the report as two link buttons', () => {
  it('is a valid new registry row with the Meet button first and the report button second', () => {
    const row = templateCreateSchema.parse(TEACHER_LESSON_V4);
    expect(urls(row)).toEqual([
      'https://api.ayatalbayan.com/meet/{{1}}',
      'https://app.ayatalbayan.com/teacher-report/{{1}}',
    ]);
    expect(row.buttons.map((b) => b.text)).toEqual(['Google Meet', 'تقرير الحلقة']);
    expect(TEMPLATE_KEYS).toContain(row.key);
    expect(isLessonTimed(row.key)).toBe(true);
  });

  it('has a Meta sample for every {{n}} and for each button', () => {
    const used = [...TEACHER_LESSON_V4.body.matchAll(/\{\{(\d+)\}\}/g)].map((m) => Number(m[1]));
    expect(new Set(used).size).toBe(TEACHER_LESSON_V4.params.length);
    expect(Math.max(...used)).toBe(TEACHER_LESSON_V4.params.length);
    expect(TEACHER_LESSON_V4.params.every((p) => p.sample.trim() !== '')).toBe(true);
    expect(TEACHER_LESSON_V4.buttons.every((b) => b.type === 'url' && b.example)).toBe(true);
  });

  it('keeps the links out of the fixed text: the meeting place is one variable', () => {
    expect(TEACHER_LESSON_V4.params.at(-1)?.name).toBe('meeting_place');
    expect(TEACHER_LESSON_V4.body).not.toMatch(/https?:/);
    expect(TEACHER_LESSON_V4.footer).toBe('أكاديمية آيات البيان');
  });

  it('goes on a crm line under its crm_name, else its own name (as v3)', () => {
    const row = { key: 'teacher_lesson_v4', meta_name: 'teacher_lesson_v4', language: 'ar' };
    expect(crmTemplateName(row)).toBe('teacher_lesson_v4');
    expect(crmTemplateName({ ...row, crm_name: 'teacher_meet_v1' })).toBe('teacher_meet_v1');
  });
});
