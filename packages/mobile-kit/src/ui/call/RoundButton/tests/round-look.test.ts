import { Platform } from 'react-native';
import { palette } from '../../../../theme';
import { roundLook } from '../round-look';

const color = palette.dark;
const setIos = (version: string | undefined) => {
  Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
  Object.defineProperty(Platform, 'Version', { value: version, configurable: true });
};
const ring = { borderWidth: 1.5, borderColor: color.coverInk };

afterEach(() => setIos(undefined));

test('end and accept are solid circles with no ring, on every platform', () => {
  setIos('26.0');
  expect(roundLook({ tone: 'end', pressed: undefined, color, opaque: false })).toEqual({
    fill: color.badSolid,
    ink: color.onBad,
    edge: {},
    liquid: false,
  });
  expect(roundLook({ tone: 'accept', pressed: undefined, color, opaque: false })).toEqual({
    fill: color.lapisFill,
    ink: color.onLapis,
    edge: {},
    liquid: false,
  });
});

test('before iOS 26: a plain control is a ring on the cover, and fills when switched on', () => {
  setIos('18.6');
  expect(roundLook({ tone: 'plain', pressed: false, color, opaque: false })).toEqual({
    fill: 'transparent',
    ink: color.coverInk,
    edge: ring,
    liquid: false,
  });
  expect(roundLook({ tone: 'plain', pressed: true, color, opaque: false })).toEqual({
    fill: color.coverInk,
    ink: color.cover,
    edge: ring,
    liquid: false,
  });
});

test('iOS 26: an off plain control sits on Liquid Glass and keeps its 3:1 ring', () => {
  setIos('26.0');
  expect(roundLook({ tone: 'plain', pressed: false, color, opaque: false })).toEqual({
    fill: 'transparent',
    ink: color.coverInk,
    edge: ring,
    liquid: true,
  });
  expect(roundLook({ tone: 'plain', pressed: undefined, color, opaque: false }).liquid).toBe(true);
});

test('iOS 26: a switched-on control stays solid, and Reduce Transparency drops the glass', () => {
  setIos('26.0');
  expect(roundLook({ tone: 'plain', pressed: true, color, opaque: false }).liquid).toBe(false);
  expect(roundLook({ tone: 'plain', pressed: false, color, opaque: true }).liquid).toBe(false);
});

test('Android never asks for the glass', () => {
  Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
  Object.defineProperty(Platform, 'Version', { value: 36, configurable: true });
  expect(roundLook({ tone: 'plain', pressed: false, color, opaque: false }).liquid).toBe(false);
});
