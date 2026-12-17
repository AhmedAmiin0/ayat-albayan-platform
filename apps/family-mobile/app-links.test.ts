import { intentFiltersOf } from '@ab/shared';
import app from './app.json';

// docs/72 Part 6: the claimed family rows are the only App Links the binary declares.
describe('the family app links', () => {
  it('declares exactly the verified intent filters of the family rows', () => {
    expect(app.expo.android.intentFilters).toEqual(intentFiltersOf('family'));
  });

  it('never claims the shared join page or the unclaimed feedback page', () => {
    const prefixes = app.expo.android.intentFilters.flatMap((f) =>
      f.data.map((d) => `${d.host}${d.pathPrefix}`),
    );
    expect(prefixes).not.toContain('app.ayatalbayan.com/join/');
    expect(prefixes).not.toContain('app.ayatalbayan.com/feedback/');
  });

  it('waits for the Apple account: no iOS associated domains', () => {
    expect(JSON.stringify(app.expo.ios)).not.toContain('associatedDomains');
  });

  it('opens the in-app browser tab through the expo-web-browser plugin', () => {
    expect(app.expo.plugins).toContain('expo-web-browser');
  });
});
