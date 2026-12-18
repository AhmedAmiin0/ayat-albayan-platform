import { t } from '@ab/mobile-kit';
import app from '../app.json';

// The chat records voice notes (inbox/composer/voice) through expo-audio's recorder, which is
// compiled into the APK whatever these props say; RECORD_AUDIO reaches the manifest through the
// webrtc plugin below (recordAudioAndroid stays false until the next APK sets it true). Still no
// background service.
// docs/28 PR 2: in-app WhatsApp voice calls need the microphone, so RECORD_AUDIO is
// no longer blocked: react-native-webrtc's plugin declares it and every plugin that names the
// microphone carries the same MSA rationale (a `false` there would block or delete it again).
// docs/35: the meetings room joins it; the camera and microphone texts name the meetings too.
const plugin = (name: string): unknown =>
  app.expo.plugins.find((p) => (Array.isArray(p) ? p[0] : p) === name);

test('expo-audio props unchanged (recording rides on the webrtc RECORD_AUDIO; no background service); its iOS microphone text is the shared rationale', () => {
  expect(plugin('expo-audio')).toEqual([
    'expo-audio',
    {
      microphonePermission: t.mobileRoom.native.mic,
      recordAudioAndroid: false,
      enableBackgroundPlayback: false,
    },
  ]);
});

test('the calls and the room: webrtc with the MSA rationales; RECORD_AUDIO is not blocked', () => {
  expect(plugin('@config-plugins/react-native-webrtc')).toEqual([
    '@config-plugins/react-native-webrtc',
    { microphonePermission: t.mobileRoom.native.mic, cameraPermission: t.mobileRoom.native.camera },
  ]);
  expect(app.expo.android.blockedPermissions).not.toContain('android.permission.RECORD_AUDIO');
  // No «draw over other apps»; no broad photo access: the system photo picker needs none, and
  // Google Play refuses the app without a photo-permission declaration while it is requested.
  expect(app.expo.android.blockedPermissions).toEqual([
    'android.permission.SYSTEM_ALERT_WINDOW',
    'android.permission.READ_MEDIA_IMAGES',
  ]);
});

test('screen share (docs/78 Part 3): the media-projection foreground service LiveKit runs', () => {
  expect(app.expo.android.permissions).toEqual([
    'android.permission.FOREGROUND_SERVICE',
    'android.permission.FOREGROUND_SERVICE_MEDIA_PROJECTION',
  ]);
  expect(app.expo.android.blockedPermissions).not.toContain('android.permission.FOREGROUND_SERVICE');
});

test('LiveKit (docs/35): its expo plugin with the communication audio type', () => {
  expect(plugin('@livekit/react-native-expo-plugin')).toEqual([
    '@livekit/react-native-expo-plugin',
    { android: { audioType: 'communication' } },
  ]);
});

test('version 0.9.0, the APK with expo-web-browser (an OTA never reaches 0.8.x); no forcesRTL', () => {
  expect(app.expo.version).toBe('0.9.0');
  expect(JSON.stringify(app)).not.toContain('forcesRTL');
});

test('Face ID: the local-authentication plugin carries the iOS usage text', () => {
  expect(plugin('expo-local-authentication')).toEqual([
    'expo-local-authentication',
    { faceIDPermission: expect.stringContaining('Face ID') },
  ]);
});
