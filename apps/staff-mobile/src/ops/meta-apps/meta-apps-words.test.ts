import { ApiError, t, ltr } from '@ab/mobile-kit';
import { aMetaApp, SECOND_APP_ID } from './meta-apps-fixtures';
import {
  appChips,
  appSubtitle,
  deleteErrorText,
  linkedAppName,
  NO_APP,
  pickerItems,
  secretChip,
  toMetaAppId,
} from './meta-apps-words';

const m = t.metaApps;

test('the subtitle isolates the app id and the version', () => {
  expect(appSubtitle(aMetaApp())).toBe(`${ltr('1234567890')} · ${ltr('v23.0')}`);
});

test('chips: on or off, the linked count, then each secret saved or not', () => {
  const secret = (name: 'app_secret' | 'verify_token' | 'access_token', set: boolean) =>
    `${m.secrets[name]}: ${set ? m.secrets.set : m.secrets.unset}`;
  expect(appChips(aMetaApp()).map((c) => c.label)).toEqual([
    m.fields.enabled,
    m.fields.linked.replace('{count}', '2'),
    secret('app_secret', true),
    secret('verify_token', false),
    secret('access_token', true),
  ]);
  const off = appChips(aMetaApp({ enabled: false, has_app_secret: false }));
  expect(off[0]).toEqual({ tone: 'neutral', glyph: 'hollow', label: m.fields.disabled });
  expect(off[2]).toEqual({ tone: 'neutral', glyph: 'hollow', label: secret('app_secret', false) });
});

test('a secret chip says saved or not saved, never the value', () => {
  expect(secretChip(true)).toEqual({ tone: 'ok', glyph: 'fill', label: m.secrets.set });
  expect(secretChip(false)).toEqual({ tone: 'neutral', glyph: 'hollow', label: m.secrets.unset });
});

test('a delete refused while numbers are linked says so; anything else says the delete failed', () => {
  const inUse = new ApiError(409, { code: 'meta_app_in_use', message: 'x' });
  expect(deleteErrorText(inUse)).toBe(m.errors.meta_app_in_use);
  const boom = new ApiError(500, { code: 'boom', message: 'x' });
  expect(deleteErrorText(boom)).toBe(m.errors.deleteFailed);
  expect(deleteErrorText(new Error('offline'))).toBe(m.errors.deleteFailed);
});

test('the picker offers «none» first, then every app; a stopped one says so', () => {
  const apps = [aMetaApp(), aMetaApp({ id: SECOND_APP_ID, label: 'Other', enabled: false })];
  expect(pickerItems(apps)).toEqual([
    { value: NO_APP, label: m.picker.none },
    { value: aMetaApp().id, label: 'Academy app' },
    { value: SECOND_APP_ID, label: `Other · ${m.fields.disabled}` },
  ]);
  expect(toMetaAppId(NO_APP)).toBeNull();
  expect(toMetaAppId(SECOND_APP_ID)).toBe(SECOND_APP_ID);
});

test('the linked app by name, «none» when unlinked, the id when the app is unknown', () => {
  const apps = [aMetaApp()];
  const line = (name: string) => `${m.picker.label}: ${name}`;
  expect(linkedAppName(apps, aMetaApp().id)).toBe(line('Academy app'));
  expect(linkedAppName(apps, null)).toBe(line(m.picker.none));
  expect(linkedAppName([], SECOND_APP_ID)).toBe(line(ltr(SECOND_APP_ID)));
});
