import { renderRouter, screen } from 'expo-router/testing-library';
import { Slot } from 'expo-router';
import { AppText } from '@ab/mobile-kit';
import OldStudentFile from '../../../app/teacher/reports/student/[id]';
import OldAttendance from '../../../app/teacher/reports/student/attendance/[id]';
import OldLessonFiles from '../../../app/teacher/reports/student/lesson-files/[id]';
import OldRecordings from '../../../app/teacher/reports/student/recordings/[id]';
import OldStudents from '../../../app/teacher/more/students';
import OldMessages from '../../../app/teacher/more/messages';
import OldChat from '../../../app/(teacher-chat)/teacher/more/messages/[studentId]';
import StudentAttendance from '../../../app/teacher/students/attendance/[id]';

const stub = (label: string) => () => <AppText>{label}</AppText>;
const app = {
  _layout: () => <Slot />,
  'teacher/reports/student/[id]': OldStudentFile,
  'teacher/reports/student/attendance/[id]': OldAttendance,
  'teacher/reports/student/lesson-files/[id]': OldLessonFiles,
  'teacher/reports/student/recordings/[id]': OldRecordings,
  'teacher/more/students': OldStudents,
  'teacher/more/messages': OldMessages,
  '(teacher-chat)/teacher/more/messages/[studentId]': OldChat,
  'teacher/students/index': stub('students'),
  'teacher/students/attendance/[id]': StudentAttendance,
  'teacher/students/[id]': stub('student-file'),
  'teacher/students/lesson-files/[id]': stub('lesson-files'),
  'teacher/students/recordings/[id]': stub('recordings'),
  'teacher/messages/index': stub('messages'),
  '(teacher-chat)/teacher/messages/[studentId]': stub('student-chat'),
};

test.each([
  ['/teacher/reports/student/s1', 'student-file', '/teacher/students/s1'],
  ['/teacher/reports/student/attendance/s1', 'student-file', '/teacher/students/s1'],
  ['/teacher/students/attendance/s1', 'student-file', '/teacher/students/s1'],
  ['/teacher/reports/student/lesson-files/l1', 'lesson-files', '/teacher/students/lesson-files/l1'],
  ['/teacher/reports/student/recordings/s1', 'recordings', '/teacher/students/recordings/s1'],
  ['/teacher/more/students', 'students', '/teacher/students'],
  ['/teacher/more/messages', 'messages', '/teacher/messages'],
  ['/teacher/more/messages/s1', 'student-chat', '/teacher/messages/s1'],
])('the old path %s opens %s at %s', async (from, label, to) => {
  const pending = renderRouter(app, { initialUrl: from });
  await pending;
  expect(await screen.findByText(label)).toBeTruthy();
  expect(pending.getPathname()).toBe(to);
});
