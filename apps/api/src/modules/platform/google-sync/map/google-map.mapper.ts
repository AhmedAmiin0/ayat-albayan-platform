import type { GoogleFound, GoogleStudentMapRow, GoogleTeacherMapRow } from '@ab/catalog';
import type { StudentRow, TeacherRow } from './google-map.queries';
import { suggestCalendar, suggestFolder, type SummaryLink } from './suggest';

type StudentFilesView = Pick<
  GoogleStudentMapRow,
  'folder_id' | 'attendance_sheet_id' | 'create_new' | 'confirmed_at'
>;

const NO_FILES: StudentFilesView = {
  folder_id: null,
  attendance_sheet_id: null,
  create_new: false,
  confirmed_at: null,
};

/** A confirmed row with no folder means «make a new one» (docs/24 §3). */
function filesView(files: StudentRow['files']): StudentFilesView {
  if (!files) return NO_FILES;
  const { folder_id, attendance_sheet_id, confirmed_at } = files;
  return { folder_id, attendance_sheet_id, create_new: folder_id === null, confirmed_at };
}

function suggestionView(s: SummaryLink | null): GoogleStudentMapRow['suggestion'] {
  return s ? { folder_id: s.folderId, attendance_sheet_id: s.sheetId, name: s.name } : null;
}

export function studentView(r: StudentRow, links: readonly SummaryLink[]): GoogleStudentMapRow {
  return {
    student_id: r.id,
    code: r.code,
    name: r.name,
    ...filesView(r.files),
    suggestion: suggestionView(suggestFolder(r.name, links)),
  };
}

const NO_CALENDAR = { calendar_id: null, calendar_name: null, confirmed_at: null };

export function teacherView(t: TeacherRow, calendars: readonly GoogleFound[]): GoogleTeacherMapRow {
  const { calendar_id, calendar_name, confirmed_at } = t.calendar ?? NO_CALENDAR;
  return {
    teacher_id: t.id,
    name: t.display_name_ar,
    calendar_id,
    calendar_name,
    confirmed_at,
    suggestion: suggestCalendar(t, calendars),
  };
}
