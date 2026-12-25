import { z } from 'zod';

/** What the phone keeps for itself, whoever is signed in. */
export const deviceKeyName = z.enum([
  'locale',
  'localeReload',
  'clock',
  'appearance',
  'pushOptOut',
  'pushAsked',
  'callFullScreenAsked',
  'roomDevices',
  'teacherHome',
  'inboxDensity',
  'scheduleAdmin',
  'scheduleSales',
  'scheduleTeacher',
]);
export type DeviceKeyName = z.infer<typeof deviceKeyName>;

/** What belongs to one sign-in, so two academies on one phone never share it. */
export const academyKeyName = z.enum([
  'queryCache',
  'pushToken',
  'pushDeviceKey',
  'playerResume',
  'pickedChild',
  'seenReports',
  'reportDrafts',
  'inboxFile',
  'biometricOn',
  'biometricDeclined',
]);
export type AcademyKeyName = z.infer<typeof academyKeyName>;

/** The same, kept once per part: a language, a lesson room. */
export const academyPartKeyName = z.enum(['textOverrides', 'mushaf', 'book']);
export type AcademyPartKeyName = z.infer<typeof academyPartKeyName>;
