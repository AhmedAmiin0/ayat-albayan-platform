import app from '../app.json';
import pkg from '../package.json';

// docs/79 §5: the lesson call rings from a full-screen notification, never an overlay or a
// phone-call foreground service of its own. FOREGROUND_SERVICE itself belongs to the screen
// share (docs/78 Part 3), so only the call's own permissions are pinned here.
const PLUGIN = '../../packages/mobile-kit/modules/lesson-call/plugin/app.plugin.ts';
const CALL_SERVICE = 'android.permission.FOREGROUND_SERVICE_PHONE_CALL';

test('keeps blocking the overlay and asks for no phone-call foreground service', () => {
  expect(app.expo.android.blockedPermissions).toContain('android.permission.SYSTEM_ALERT_WINDOW');
  expect(JSON.stringify(app)).not.toContain(CALL_SERVICE);
});

test('links the lesson call module and applies its manifest plugin', () => {
  expect(pkg.expo.autolinking.nativeModulesDir).toBe('../../packages/mobile-kit/modules');
  expect(app.expo.plugins).toContain(PLUGIN);
});

test('staff windows stay recordable: the plugin runs without the secure-windows switch', () => {
  expect(JSON.stringify(app.expo.plugins)).not.toContain('secureWindows');
});
