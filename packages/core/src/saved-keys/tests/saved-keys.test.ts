import { describe, expect, it } from 'vitest';
import { academyKey, academyKeyName, academyPartKeyName, deviceKey, deviceKeyName } from '..';

const DEVICE = [
  ['locale', 'ab.locale'],
  ['localeReload', 'ab.locale.reload'],
  ['clock', 'ab.clock'],
  ['appearance', 'appearance'],
  ['pushOptOut', 'push.optOut'],
  ['pushAsked', 'push.asked'],
  ['callFullScreenAsked', 'lessonCall.fullScreenAsked'],
  ['roomDevices', 'ab.room.devices'],
  ['teacherHome', 'ab.teacher.home.v1'],
  ['inboxDensity', 'ab.inbox.density'],
  ['scheduleAdmin', 'ab.schedule.admin'],
  ['scheduleSales', 'ab.schedule.sales'],
  ['scheduleTeacher', 'ab.schedule.teacher'],
] as const;

const ACADEMY = [
  ['queryCache', 'ab-query-cache'],
  ['pushToken', 'push.token'],
  ['pushDeviceKey', 'push.deviceKey'],
  ['playerResume', 'ab.player.resume'],
  ['pickedChild', 'ab.portal.picked-child'],
  ['seenReports', 'ab.portal.seen-reports'],
  ['reportDrafts', 'ab.report-drafts'],
  ['inboxFile', 'ab-inbox.db'],
  ['biometricOn', 'ab.biometric.enabled'],
  ['biometricDeclined', 'ab.biometric.declined'],
] as const;

const PART = [
  ['textOverrides', 'ar', 'ab.i18n.overrides.ar'],
  ['mushaf', 'lesson-L1', 'mushaf:lesson-L1'],
  ['book', 'lesson-L1', 'book:lesson-L1'],
] as const;

describe('the names of today', () => {
  it.each(DEVICE)('%s of the device', (name, saved) => {
    expect(deviceKey(name)).toBe(saved);
  });

  it.each(ACADEMY)('%s of the academy', (name, saved) => {
    expect(academyKey(name)).toBe(saved);
  });

  it.each(PART)('%s with its part %s', (name, part, saved) => {
    expect(academyKey(name, { part })).toBe(saved);
  });

  it('the sign-in, named after the address it was made at', () => {
    expect(academyKey('signIn', { address: 'sample' })).toBe('sb-sample-auth-token');
  });

  it('are all written out here', () => {
    expect(DEVICE.map(([name]) => name)).toEqual(deviceKeyName.options);
    expect(ACADEMY.map(([name]) => name)).toEqual(academyKeyName.options);
    expect(PART.map(([name]) => name)).toEqual(academyPartKeyName.options);
  });

  it('keep a part as it is', () => {
    expect(academyKey('book', { part: '$&{part}' })).toBe('book:$&{part}');
  });
});

describe('names of one academy among several', () => {
  const namesOf = (academy: string) => [
    academyKey('signIn', { academy }),
    ...academyKeyName.options.map((name) => academyKey(name, { academy })),
    ...academyPartKeyName.options.map((name) => academyKey(name, { academy, part: 'x1' })),
  ];

  it("never meet: not another academy, not today's names, not the device", () => {
    const today = [...DEVICE, ...ACADEMY].map(([, saved]) => saved);
    const all = [...today, ...namesOf('noor'), ...namesOf('huda')];
    expect(new Set(all).size).toBe(all.length);
  });

  it('carry the academy, the name and the part', () => {
    expect(academyKey('reportDrafts', { academy: 'noor' })).toBe('ab.noor.reportDrafts');
    expect(academyKey('book', { academy: 'noor', part: 'L1' })).toBe('ab.noor.book.L1');
  });

  it('the sign-in no longer names an address, so it survives a move', () => {
    expect(academyKey('signIn', { academy: 'noor' })).toBe('ab.noor.signIn');
  });

  it('fit the keystore, which takes letters, digits, dots, dashes and underscores', () => {
    for (const name of namesOf('noor-1')) expect(name).toMatch(/^[\w.-]+$/);
  });
});
