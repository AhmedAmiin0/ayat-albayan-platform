import type { APIRequestContext } from '@playwright/test';
import { USERS } from '../../core/users';
import type { DeviceApp, LinkScene } from '../device.types';
import { PACKAGE } from '../phone';
import { invitedMeeting, seedDeviceFamily } from '../scene';
import { grantRoom } from '../states';

// The hosts below are only text inside the phone's intents: nothing requests them.
const INVALID = 'تعذّر فتح هذا الرابط في التطبيق';
const TEACHER_REPORT = 'https://app.ayatalbayan.com/teacher-report';

/** The family app: a meeting's invitation opens the meeting's preview. */
async function familyScene(request: APIRequestContext): Promise<LinkScene> {
  const family = await seedDeviceFamily(true);
  const invited = { title: 'اجتماع الرابط', studentId: family.first.id };
  const meeting = await invitedMeeting(request, invited);
  const login = { CODE: family.first.code, PASSWORD: family.password };
  return {
    app: 'family',
    signIn: [['family/sign-in', login], () => grantRoom(PACKAGE.family)],
    home: 'الرئيسية',
    link: { url: meeting.link, text: 'انضم الآن' },
    earlier: { url: meeting.brokenLink, text: INVALID },
  };
}

/** The staff app as a teacher: a lesson's report link opens that report's form. */
async function staffScene(): Promise<LinkScene> {
  const family = await seedDeviceFamily(false);
  const { email, password } = USERS.teacher;
  return {
    app: 'staff',
    signIn: [['staff/sign-in', { WHO: 'teacher', EMAIL: email, PASSWORD: password }]],
    home: 'جدولي',
    link: { url: `${TEACHER_REPORT}/${family.lessonId}`, text: 'تقرير الحلقة' },
    earlier: { url: `${TEACHER_REPORT}/old-link`, text: INVALID },
  };
}

const SCENES = { family: familyScene, staff: staffScene } as const satisfies Record<
  DeviceApp,
  (request: APIRequestContext) => Promise<LinkScene>
>;

export const linkScene = (app: DeviceApp, request: APIRequestContext): Promise<LinkScene> =>
  SCENES[app](request);
