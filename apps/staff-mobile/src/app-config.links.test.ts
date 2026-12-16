import { claimedRows, intentFiltersOf } from '@ab/shared';
import app from '../app.json';

// docs/72 Part 6: Android opens a link in this app only for the rows the shared table gives it.
const filters: unknown[] = app.expo.android.intentFilters;

test('the verified https app links are exactly the staff rows of the shared link table', () => {
  expect(filters).toEqual(intentFiltersOf('staff'));
  expect(filters).toHaveLength(claimedRows('staff').length);
});

test('every app link is auto-verified against the host assetlinks.json', () => {
  expect(filters.length).toBeGreaterThan(0);
  expect(JSON.stringify(filters)).not.toContain('"autoVerify":false');
});

test('no customer or shared host path is claimed here', () => {
  const paths = JSON.stringify(filters);
  expect(paths).not.toContain('"/report/"');
  expect(paths).not.toContain('family.ayatalbayan.com');
  expect(paths).not.toContain('"/meet/"');
});

test('Android only: no iOS associated domains until the Apple account exists', () => {
  expect(JSON.stringify(app.expo.ios)).not.toContain('associatedDomains');
});

test('the in-app browser tab of the invalid-link screen ships with its config plugin', () => {
  expect(app.expo.plugins).toContain('expo-web-browser');
});
