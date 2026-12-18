import app from '../app.json';
import pkg from '../package.json';

// docs/79 §5: the lesson call rings from a full-screen notification, never a foreground service
// or an overlay, so both stay blocked while the call module and its plugin are linked.
const PLUGIN = '../../packages/mobile-kit/modules/lesson-call/plugin/app.plugin.ts';

test('keeps blocking the foreground service and the overlay permission', () => {
  expect(app.expo.android.blockedPermissions).toEqual(
    expect.arrayContaining([
      'android.permission.FOREGROUND_SERVICE',
      'android.permission.SYSTEM_ALERT_WINDOW',
    ]),
  );
});

test('links the lesson call module and applies its manifest plugin', () => {
  expect(pkg.expo.autolinking.nativeModulesDir).toBe('../../packages/mobile-kit/modules');
  expect(app.expo.plugins).toContain(PLUGIN);
});
