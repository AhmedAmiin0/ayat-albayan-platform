import { z } from 'zod';
import {
  academyKeyName,
  academyPartKeyName,
  deviceKeyName,
  type AcademyKeyName,
  type AcademyPartKeyName,
  type DeviceKeyName,
} from './saved-keys.schemas';
import type { AcademyPartPlace, AcademyPlace, AnyPlace, SignInPlace } from './saved-keys.types';

// Installed phones look for what they saved under exactly these names: a changed letter loses it.
// A name only a browser saves stays with the web code that reads it.

const DEVICE_NAMES = z.record(deviceKeyName, z.string()).readonly().decode({
  locale: 'ab.locale',
  localeReload: 'ab.locale.reload',
  clock: 'ab.clock',
  appearance: 'appearance',
  pushOptOut: 'push.optOut',
  pushAsked: 'push.asked',
  callFullScreenAsked: 'lessonCall.fullScreenAsked',
  roomDevices: 'ab.room.devices',
  teacherHome: 'ab.teacher.home.v1',
  inboxDensity: 'ab.inbox.density',
  scheduleAdmin: 'ab.schedule.admin',
  scheduleSales: 'ab.schedule.sales',
  scheduleTeacher: 'ab.schedule.teacher',
});

const anyAcademyName = z.enum(['signIn', ...academyKeyName.options, ...academyPartKeyName.options]);

/** The names without an academy; `{part}` is where the part or the address goes. */
const ACADEMY_NAMES = z.record(anyAcademyName, z.string()).readonly().decode({
  signIn: 'sb-{part}-auth-token',
  queryCache: 'ab-query-cache',
  pushToken: 'push.token',
  pushDeviceKey: 'push.deviceKey',
  playerResume: 'ab.player.resume',
  pickedChild: 'ab.portal.picked-child',
  seenReports: 'ab.portal.seen-reports',
  reportDrafts: 'ab.report-drafts',
  inboxFile: 'ab-inbox.db',
  biometricOn: 'ab.biometric.enabled',
  biometricDeclined: 'ab.biometric.declined',
  textOverrides: 'ab.i18n.overrides.{part}',
  mushaf: 'mushaf:{part}',
  book: 'book:{part}',
});

/** The saved name of something the phone keeps whoever is signed in. */
export const deviceKey = (name: DeviceKeyName): string => DEVICE_NAMES[name];

/** The saved name of something that belongs to one sign-in: today's, or its own per academy. */
export function academyKey(name: 'signIn', place: SignInPlace): string;
export function academyKey(name: AcademyKeyName, place?: AcademyPlace): string;
export function academyKey(name: AcademyPartKeyName, place: AcademyPartPlace): string;
export function academyKey(name: z.infer<typeof anyAcademyName>, place: AnyPlace = {}): string {
  const { academy, address = '', part = address } = place;
  if (academy === undefined) return ACADEMY_NAMES[name].replace('{part}', () => part);
  return ['ab', academy, name, part].filter((piece) => piece !== '').join('.');
}
