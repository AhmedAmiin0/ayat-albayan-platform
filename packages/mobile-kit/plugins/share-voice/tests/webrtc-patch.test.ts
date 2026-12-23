import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

// The installed share service the plugin's manifest types refer to: pnpm applies the patch on
// install, and Gradle compiles this source (the library ships no prebuilt AAR).
const root = dirname(require.resolve('@livekit/react-native-webrtc/package.json'));
const SERVICE = 'android/src/main/java/com/oney/WebRTCModule/MediaProjectionService.java';
const source = readFileSync(join(root, SERVICE), 'utf8');

const filesUnder = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true, recursive: true }).map((entry) => entry.name);

test('the share service adds the microphone type only once RECORD_AUDIO is granted', () => {
  expect(source).toContain('checkSelfPermission(Manifest.permission.RECORD_AUDIO)');
  expect(source).toMatch(
    /FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION\s*\|\s*ServiceInfo\.FOREGROUND_SERVICE_TYPE_MICROPHONE/,
  );
});

test('a refused microphone type falls back to the screen share alone, never a crash', () => {
  expect(source).toContain('catch (RuntimeException e)');
  expect(source).toContain(
    'startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION)',
  );
});

test('never the camera type', () => {
  expect(source).not.toContain('FOREGROUND_SERVICE_TYPE_CAMERA');
});

test('built from source: no prebuilt AAR could skip the patch', () => {
  expect(filesUnder(join(root, 'android')).filter((name) => name.endsWith('.aar'))).toEqual([]);
});

test('stopping the share stops the service (and its microphone type), not only a disposed track', () => {
  const controller = readFileSync(
    join(root, 'android/src/main/java/com/oney/WebRTCModule/ScreenCaptureController.java'),
    'utf8',
  );
  expect(controller).toMatch(
    /public boolean stopCapture\(\) \{[\s\S]*?super\.stopCapture\(\)[\s\S]*?MediaProjectionService\.abort\(context\)/,
  );
});
