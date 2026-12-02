import { describe, expect, it } from 'vitest';
import { studentView, teacherView } from '@/modules/platform/google-sync/map/google-map.mapper';
import type { StudentRow, TeacherRow } from '@/modules/platform/google-sync/map/google-map.queries';

const student = (files: StudentRow['files']): StudentRow => ({
  id: 's1',
  code: 'AB-0001',
  name: 'طالب',
  files,
});
const teacher = (calendar: TeacherRow['calendar']): TeacherRow => ({
  id: 't1',
  display_name_ar: 'معلم',
  display_name_en: null,
  google_calendar_id: null,
  calendar,
});

describe('studentView (docs/24 §3)', () => {
  it('an unmapped student has no files and no «create new»', () => {
    expect(studentView(student(null), [])).toEqual({
      student_id: 's1',
      code: 'AB-0001',
      name: 'طالب',
      folder_id: null,
      attendance_sheet_id: null,
      create_new: false,
      confirmed_at: null,
      suggestion: null,
    });
  });

  it('a confirmed row without a folder means create a new one', () => {
    const files = { folder_id: null, attendance_sheet_id: null, confirmed_at: '2026-11-01T00:00Z' };
    const view = studentView(student(files), []);
    expect(view.create_new).toBe(true);
    expect(view.confirmed_at).toBe('2026-11-01T00:00Z');
  });

  it('a mapped folder is kept and suggests from the summary links', () => {
    const files = { folder_id: 'F', attendance_sheet_id: 'S', confirmed_at: '2026-11-01T00:00Z' };
    const links = [{ name: 'طالب', folderId: 'F2', sheetId: null }];
    const view = studentView(student(files), links);
    expect(view).toMatchObject({ folder_id: 'F', attendance_sheet_id: 'S', create_new: false });
    expect(view.suggestion).toEqual({ folder_id: 'F2', attendance_sheet_id: null, name: 'طالب' });
  });
});

describe('teacherView (docs/24 §3)', () => {
  it('an unmapped teacher shows no calendar', () => {
    expect(teacherView(teacher(null), [])).toEqual({
      teacher_id: 't1',
      name: 'معلم',
      calendar_id: null,
      calendar_name: null,
      confirmed_at: null,
      suggestion: null,
    });
  });

  it('a confirmed calendar is shown as recorded', () => {
    const calendar = { calendar_id: 'C', calendar_name: 'حلقات', confirmed_at: '2026-11-01T00:00Z' };
    expect(teacherView(teacher(calendar), [])).toMatchObject({
      calendar_id: 'C',
      calendar_name: 'حلقات',
      confirmed_at: '2026-11-01T00:00Z',
    });
  });
});
