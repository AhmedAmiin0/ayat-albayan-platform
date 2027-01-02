import app from '../app.json';

const PLUGIN = '../../packages/mobile-kit/plugins/pressed-link/app.plugin.ts';
const SHARES = './plugins/share-intent/app.plugin.ts';

// Expo runs the mods of one file last listed first, and pressed-link adds its line to the
// onNewIntent that share-intent writes; the other way round MainActivity would have two.
test('the pressed-link plugin is listed, before share-intent', () => {
  const { plugins } = app.expo;
  expect(plugins).toContain(PLUGIN);
  expect(plugins.indexOf(PLUGIN)).toBeLessThan(plugins.indexOf(SHARES));
});
