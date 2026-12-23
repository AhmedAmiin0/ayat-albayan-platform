import type { ChildProcess } from 'node:child_process';
import { expect, test } from '../../support/core/fixtures';
import { USERS } from '../../support/core/users';
import {
  dumpUi,
  finishRecording,
  flows,
  HELPER,
  key,
  saveLogs,
  seedDeviceFamily,
  seedMeeting,
  seedStaffScene,
  startRecording,
  stopRecording,
} from '../../support/device';

// The staff app (release APK) on the Android emulator: android-device.yml runs it with
// DEVICE_APP=staff, every other e2e run skips it. Each step leaves a screenshot (and the home
// screens their view tree) in SHOTS; a failed flow is listed at the end.

const VIDEO = 'play-video-staff.mp4';

const TABS = {
  admin: ['الجدول', 'المحادثات', 'الطلاب', 'المزيد', 'اليوم'],
  teacher: ['جدولي', 'الطلاب', 'المزيد', 'اليوم'],
  helper: ['المحادثات', 'المزيد'],
} as const;

const tabSteps = (who: keyof typeof TABS) =>
  TABS[who].map((tab, i) => ['staff/tab', { TAB: tab, SHOT: `${who}-1${i}-tab` }] as const);

const backTwice = (): void => {
  key('KEYCODE_BACK');
  key('KEYCODE_BACK');
};

const signIn = (who: keyof typeof TABS, user: { email: string; password: string }) =>
  ['staff/sign-in', { WHO: who, EMAIL: user.email, PASSWORD: user.password }] as const;

test.describe('the staff app on a phone', () => {
  test.skip(process.env.DEVICE_APP !== 'staff', 'android-device.yml only (DEVICE_APP=staff)');
  test.beforeEach(() => {
    test.skip(test.info().project.name !== 'desktop', 'one phone, one run');
  });

  test('admin, teacher and assistant screens', async () => {
    test.setTimeout(45 * 60_000);
    const chats = await seedStaffScene();
    const family = await seedDeviceFamily(false);
    const meeting = await seedMeeting();
    const student = family.first.name;
    const film: ChildProcess[] = [];
    const failed = flows([
      signIn('admin', USERS.admin),
      () => dumpUi('admin-home'),
      ...tabSteps('admin'),
      ['staff/chat-tabs', {}],
      () => dumpUi('admin-chats'),
      ['staff/chat-open', { NAME: chats.open.name }],
      ['staff/chat-closed', { NAME: chats.closed.name }],
      ['staff/schedule', { WHO: 'admin', STUDENT: student }],
      () => dumpUi('admin-cancel-form'),
      backTwice,
      ['staff/people', { STUDENT: student, TEACHER: USERS.teacher.fullName }],
      signIn('teacher', USERS.teacher),
      () => dumpUi('teacher-home'),
      ...tabSteps('teacher'),
      ['teacher/schedule', { SECOND: family.second.name }],
      ['teacher/report', { LESSON: family.lessonId }],
      () => dumpUi('teacher-report'),
      backTwice,
      ['teacher/meeting', { MEETING: meeting }],
      () => dumpUi('teacher-meeting'),
      () => void film.push(startRecording(VIDEO, 60)),
      ['staff/share-video', { WHO: 'teacher' }],
      stopRecording,
      signIn('helper', HELPER),
      () => dumpUi('helper-home'),
      ...tabSteps('helper'),
    ]);
    await Promise.all(film.map((recorder) => finishRecording(recorder, VIDEO)));
    saveLogs('staff');
    expect(failed).toEqual([]);
  });
});
