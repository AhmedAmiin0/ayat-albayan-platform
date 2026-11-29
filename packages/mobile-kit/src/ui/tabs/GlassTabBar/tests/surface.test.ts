import { Platform } from 'react-native';
import { glass, palette } from '../../../../theme';
import { capsuleSurface, liquidGlassReady } from '../capsule-surface';

const setIos = (version: string | undefined) => {
  Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
  Object.defineProperty(Platform, 'Version', { value: version, configurable: true });
};
const light = { color: palette.light, glass: glass.light };

afterEach(() => setIos(undefined));

test('Liquid Glass only from iOS 26: older iOS, no version and Android keep the drawn fill', () => {
  setIos('26.0');
  expect(liquidGlassReady()).toBe(true);
  setIos('27.1');
  expect(liquidGlassReady()).toBe(true);
  setIos('18.6');
  expect(liquidGlassReady()).toBe(false);
  setIos(undefined);
  expect(liquidGlassReady()).toBe(false);
  Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
  Object.defineProperty(Platform, 'Version', { value: 36, configurable: true });
  expect(liquidGlassReady()).toBe(false);
});

test('before iOS 26: the translucent glass fill with its 0.5pt inset edge, as docs/29 §7', () => {
  setIos('18.6');
  expect(capsuleSurface({ opaque: false, ...light })).toEqual({
    liquid: false,
    backgroundColor: glass.light.fill,
    boxShadow: `${glass.light.shadow}, inset 0 0 0 0.5px ${glass.light.border}`,
  });
});

test('Reduce Transparency: the opaque raised fill and rule edge, even on iOS 26', () => {
  setIos('26.0');
  expect(capsuleSurface({ opaque: true, ...light })).toEqual({
    liquid: false,
    backgroundColor: palette.light.raised,
    boxShadow: `${glass.light.shadow}, inset 0 0 0 0.5px ${palette.light.rule}`,
  });
});

test('iOS 26: a clear capsule, the system glass draws the fill, edge and shadow', () => {
  setIos('26.0');
  expect(capsuleSurface({ opaque: false, ...light })).toEqual({
    liquid: true,
    backgroundColor: 'transparent',
    boxShadow: 'none',
  });
});
