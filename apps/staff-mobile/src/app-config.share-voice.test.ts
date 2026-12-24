import app from '../app.json';

const PLUGIN = '../../packages/mobile-kit/plugins/share-voice/app.plugin.ts';

test('the screen share keeps the microphone in the background through the share-voice plugin', () => {
  expect(app.expo.plugins).toContain(PLUGIN);
});

test('no camera foreground service: the own camera may pause while sharing', () => {
  expect(JSON.stringify(app)).not.toContain('FOREGROUND_SERVICE_CAMERA');
});
