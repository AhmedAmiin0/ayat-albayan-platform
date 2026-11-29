import { driveFolderLink, sheetLink } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { googleTeachers } from './google.fixture';
import {
  initialCalendar,
  NO_CALENDAR,
  parseManualLink,
  parseWindowDays,
  pickedCalendar,
} from './google-input';

const FOLDER = 'fake-folder-id-0001';
const SHEET = 'fake-sheet-id-00001';

describe('window days (7…180)', () => {
  it('accepts whole numbers in range only', () => {
    expect(parseWindowDays(' 60 ')).toBe(60);
    expect(parseWindowDays('7')).toBe(7);
    expect(parseWindowDays('180')).toBe(180);
    expect(parseWindowDays('6')).toBeNull();
    expect(parseWindowDays('181')).toBeNull();
    expect(parseWindowDays('30.5')).toBeNull();
    expect(parseWindowDays('')).toBeNull();
  });
});

describe('manual student folder link', () => {
  it('a folder link alone → folder id, no sheet', () => {
    expect(parseManualLink({ folder: driveFolderLink(FOLDER), sheet: ' ' })).toEqual({
      ok: true,
      body: { folder_id: FOLDER, attendance_sheet_id: null },
    });
  });

  it('a folder and a sheet link → both ids', () => {
    expect(parseManualLink({ folder: `${driveFolderLink(FOLDER)}?usp=sharing`, sheet: sheetLink(SHEET) })).toEqual({
      ok: true,
      body: { folder_id: FOLDER, attendance_sheet_id: SHEET },
    });
  });

  it('refuses a link with no folder id, or a sheet field that is not a spreadsheet', () => {
    expect(parseManualLink({ folder: 'https://example.test/nothing', sheet: '' })).toEqual({ ok: false, error: 'folder' });
    expect(parseManualLink({ folder: sheetLink(SHEET), sheet: '' })).toEqual({ ok: false, error: 'folder' });
    expect(parseManualLink({ folder: driveFolderLink(FOLDER), sheet: 'not a link' })).toEqual({ ok: false, error: 'sheet' });
  });
});

describe('teacher calendar pick', () => {
  const [open, bare] = googleTeachers();
  it('starts an open row on the suggestion, else empty', () => {
    expect(open && initialCalendar(open)).toBe('fake-cal-a@group.calendar.example');
    expect(bare && initialCalendar(bare)).toBe('');
  });

  it('starts a confirmed row on its calendar, or «none» when it has none', () => {
    const confirmed = { teacher_id: 't', name: 'T', calendar_name: null, suggestion: null };
    const row = { ...confirmed, confirmed_at: '2026-01-01T00:00:00Z' };
    expect(initialCalendar({ ...row, calendar_id: 'cal' })).toBe('cal');
    expect(initialCalendar({ ...row, calendar_id: null })).toBe(NO_CALENDAR);
  });

  it('«none» clears the calendar', () => {
    expect(pickedCalendar(NO_CALENDAR)).toBeNull();
    expect(pickedCalendar('cal')).toBe('cal');
  });
});
