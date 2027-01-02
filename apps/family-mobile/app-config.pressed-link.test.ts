import app from './app.json';

const PLUGIN = '../../packages/mobile-kit/plugins/pressed-link/app.plugin.ts';

test('a link pressed after Android closed the app opens: the pressed-link plugin is listed', () => {
  expect(app.expo.plugins).toContain(PLUGIN);
});
