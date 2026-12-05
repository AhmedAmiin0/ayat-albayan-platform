import { describe, expect, it } from 'vitest';
import type { ReportFileNameInput } from '@/modules/reporting/report-pdf/file-name/report-file-name.types';
import {
  reportFileName,
  safeStudentName,
} from '@/modules/reporting/report-pdf/file-name/report-file-name';

const pkg = (id: string, startsOn: string, total = 8) => ({
  id,
  lessonsTotal: total,
  startsOn,
  createdAt: `${startsOn}T08:00:00Z`,
});

const input = (over: Partial<ReportFileNameInput> = {}): ReportFileNameInput => ({
  student: { name: 'ناهد بحيري', code: 'AB-0183' },
  startsAt: new Date('2026-09-29T22:30:00Z'),
  tz: 'Asia/Riyadh',
  trial: false,
  packageN: null,
  packages: [],
  ...over,
});

describe('reportFileName: lesson-{N}-{student}.pdf, N as the PDF prints it', () => {
  it('first package: N is v_package_lessons.n', () => {
    expect(reportFileName(input({ packageN: 5, packages: [pkg('p1', '2026-09-01')] }))).toBe(
      'lesson-5-ناهد بحيري.pdf',
    );
  });

  it('second package: N is the place in that package, not the raw n', () => {
    const packages = [pkg('p2', '2026-10-01', 4), pkg('p1', '2026-09-01', 8)];
    expect(reportFileName(input({ packageN: 10, packages }))).toBe('lesson-2-ناهد بحيري.pdf');
  });

  it('lessons used before the platform move the number on', () => {
    const packages = [{ ...pkg('p1', '2026-09-01', 12), lessonsUsedBefore: 4 }];
    expect(reportFileName(input({ packageN: 3, packages }))).toBe('lesson-7-ناهد بحيري.pdf');
  });

  it('no package slot: the PDF fallback number when given', () => {
    expect(reportFileName(input({ lessonNo: 14 }))).toBe('lesson-14-ناهد بحيري.pdf');
  });

  it('a trial lesson is lesson-trial, whatever the numbers', () => {
    expect(reportFileName(input({ trial: true, lessonNo: 1 }))).toBe('lesson-trial-ناهد بحيري.pdf');
  });

  it('no slot and no fallback: the local lesson date', () => {
    expect(reportFileName(input({ lessonNo: null }))).toBe('lesson-2026-09-30-ناهد بحيري.pdf');
    expect(reportFileName(input({ tz: 'Europe/London' }))).toBe('lesson-2026-09-29-ناهد بحيري.pdf');
  });

  it('a name with a slash is made safe', () => {
    const student = { name: 'مدام / ماجده', code: 'AB-0183' };
    expect(reportFileName(input({ student, lessonNo: 2 }))).toBe('lesson-2-مدام ماجده.pdf');
  });

  it('an empty name falls back to the student code', () => {
    const student = { name: '  ', code: 'AB-0183' };
    expect(reportFileName(input({ student, lessonNo: 2 }))).toBe('lesson-2-AB-0183.pdf');
  });
});

describe('safeStudentName', () => {
  it('removes reserved and control characters and collapses whitespace', () => {
    expect(safeStudentName(' a\\b:c*d?e"f<g>h|i\u0000j \t\n k ', 'AB-1')).toBe('abcdefghij k');
  });

  it('keeps Arabic letters as they are', () => {
    expect(safeStudentName('سلمى عبد الله', 'AB-1')).toBe('سلمى عبد الله');
  });

  it('caps the name at 60 characters', () => {
    expect(safeStudentName('ب'.repeat(70), 'AB-1')).toBe('ب'.repeat(60));
    expect(safeStudentName(`${'a'.repeat(59)} b`, 'AB-1')).toBe('a'.repeat(59));
  });

  it('nothing left: the code', () => {
    expect(safeStudentName('/ : ?', 'AB-0001')).toBe('AB-0001');
  });
});
