import { Platform } from 'react-native';
import { glass, palette } from '../../../../theme';
import { capsuleSurface } from '../capsule-surface';

const setIos = (version: string | undefined) => {
  Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
  Object.defineProperty(Platform, 'Version', { value: version, configurable: true });
};
const light = { color: palette.light, glass: glass.light };

afterEach(() => setIos(undefined));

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
