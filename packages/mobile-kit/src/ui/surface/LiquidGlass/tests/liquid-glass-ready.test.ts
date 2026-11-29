import { Platform } from 'react-native';
import { liquidGlassReady } from '../liquid-glass-ready';

const setIos = (version: string | undefined) => {
  Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
  Object.defineProperty(Platform, 'Version', { value: version, configurable: true });
};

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
