import { describe, expect, it } from 'vitest';
import * as words from '@/modules/platform/google-sync/google-format';
import type { EventLesson } from '@/modules/platform/google-sync/writers/calendar/event-format';
import { eventBody } from '@/modules/platform/google-sync/writers/calendar/event-format';
import * as names from '@/modules/platform/google-sync/writers/drive/pdf-name';
import { attendanceRow } from '@/modules/platform/google-sync/writers/sheets/attendance-row';
import { brandStyle } from '@/modules/platform/google-sync/writers/sheets/sheet-style';
import { newSummaryRow } from '@/modules/platform/google-sync/writers/sheets/summary-row';

const STUDENT = 'طالب مخترع';
const TEACHER = 'معلمة مخترعة';

const LESSON: EventLesson = {
  id: 'lesson-1',
  startsAt: '2027-01-10T14:00:00Z',
  endsAt: '2027-01-10T14:45:00Z',
  status: 'scheduled',
  teacherName: TEACHER,
  students: [{ name: STUDENT, phone: '+966500000000' }],
  link: 'https://lesson.example/room',
  kind: 'package',
  byday: [0, 1, 2, 3, 4, 5, 6],
};

const FIRST_TRIAL: EventLesson = {
  ...LESSON,
  status: 'confirmed',
  students: [],
  link: null,
  kind: 'trial',
  byday: null,
};

const ATTENDANCE = attendanceRow({
  date: '2027-01-10',
  seq: 7,
  teacherName: TEACHER,
  program: 'quran',
  attendance: 'on_time',
  recited: 'التسميع',
  newMemorization: 'الحفظ',
  revision: 'المراجعة',
  gradeOverall: 'excellent',
  notes: '=1+1',
  homework: 'الواجب',
  meetingLink: 'https://lesson.example/room',
  pdfFileId: 'invented-pdf',
});

const SUMMARY = newSummaryRow(
  {
    name: STUDENT,
    teacherName: TEACHER,
    program: 'quran',
    folderId: 'invented-folder',
    attendanceSheetId: 'invented-sheet',
  },
  { first: '2027-01-03', last: '2027-01-10', count: 2 },
);

// The old script and the team find events, folders and columns by these very words.
describe('what is written to Google (R-GND-01)', () => {
  it('keeps its words, an event, a row of each sheet and the file names', async () => {
    const kept = {
      words,
      events: [LESSON, FIRST_TRIAL].flatMap((l) => [eventBody(l, 'teacher'), eventBody(l, 'main')]),
      attendance: ATTENDANCE,
      summary: SUMMARY,
      style: brandStyle(words.ATTENDANCE_HEADER.length),
      pdf: [false, true].map((alreadyInSheet) =>
        names.pdfName({ student: STUDENT, date: '2027-01-10', alreadyInSheet }),
      ),
      folder: names.studentFolderName(STUDENT),
      sheet: names.attendanceSheetName(STUDENT),
    };
    await expect(`${JSON.stringify(kept, null, 1)}\n`).toMatchFileSnapshot(
      './__snapshots__/google.json',
    );
  });
});
