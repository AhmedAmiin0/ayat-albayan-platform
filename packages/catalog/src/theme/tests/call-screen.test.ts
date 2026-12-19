import { describe, expect, it } from 'vitest';
import { callScreen, callScreenMotion, callScreenSize } from '../call-screen';
import type { CallPalette } from '../call-screen.types';
import { palette, type ThemeName } from '../theme';
import { contrast, over } from './wcag.helpers';

type Key = keyof CallPalette;

/** Text on what lies under it (a translucent fill is laid over the ground first): 4.5:1. */
const TEXT: [Key, Key][] = [
  ['title', 'ground'],
  ['body', 'ground'],
  ['muted', 'ground'],
  ['academy', 'ground'],
  ['chipInk', 'chipFill'],
  ['slideInk', 'track'],
  ['declineInk', 'declineFill'],
  ['avatarLetter', 'avatarFill'],
  ['knobIcon', 'knob'],
];
/** The marks that carry meaning (WCAG 1.4.11): the knob and the live dot, 3:1. */
const MARKS: [Key, Key][] = [
  ['knob', 'track'],
  ['knob', 'ground'],
  ['liveDot', 'ground'],
  ['avatarRing', 'avatarFill'],
];

describe.each(['dark', 'light'] as ThemeName[])('the %s call screen', (name) => {
  const c = callScreen[name];
  const seen = (fg: Key, bg: Key) => over(c[fg], over(c[bg], c.ground));

  it.each(TEXT)('%s on %s ≥ 4.5', (fg, bg) => {
    expect(contrast(seen(fg, bg), over(c[bg], c.ground))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(MARKS)('%s against %s ≥ 3', (fg, bg) => {
    expect(contrast(seen(fg, bg), over(c[bg], c.ground))).toBeGreaterThanOrEqual(3);
  });
});

it('dark is the brand green and gold (style C1)', () => {
  const c = callScreen.dark;
  expect(c.ground).toBe(palette.dark.brandTile);
  expect(c.ground).toBe('#064e3b');
  expect(c.gold).toBe('#e4c97e');
  expect(c.avatarFill).toBe('#065f46');
  expect(c.avatarRing).toBe(c.gold);
  expect(c.avatarLetter).toBe(palette.dark.goldOnCover);
  expect(c.declineFill).toBe(palette.light.badSolid);
  expect(c.declineInk).toBe(palette.light.onBad);
});

it('light is the mint margin with the green title and the gold ornament (style C2)', () => {
  const c = callScreen.light;
  expect(c.ground).toBe(palette.light.margin);
  expect(c.title).toBe('#064e3b');
  expect(c.gold).toBe(palette.light.gold);
  expect(c.knob).toBe('#047857');
  expect([c.declineFill, c.declineInk, c.declineEdge]).toEqual([
    palette.light.badSoft,
    palette.light.bad,
    palette.light.bad,
  ]);
});

it('both themes name the same colours', () => {
  expect(Object.keys(callScreen.light).sort()).toEqual(Object.keys(callScreen.dark).sort());
});

it('the slider and the decline pill keep the 44 pt target; the lantern swings 6°', () => {
  expect(callScreenSize.knob).toBeGreaterThanOrEqual(44);
  expect(callScreenSize.slider).toBeGreaterThanOrEqual(44);
  expect(callScreenMotion.swing.degrees).toBe(6);
});

it('the foot is a faint arcade of arches; no star, rosette or sparkle is left', () => {
  expect(callScreen.dark.arcade).toBe('rgba(228, 201, 126, 0.09)');
  expect(callScreen.light.arcade).toBe('rgba(183, 137, 31, 0.16)');
  expect(callScreenSize.arcade).toEqual({ height: 140, step: 44 });
  const names = [callScreen.dark, callScreenSize, callScreenMotion].flatMap((o) => Object.keys(o));
  ['rosette', 'sparkle', 'starBand', 'twinkle'].forEach((n) => expect(names).not.toContain(n));
});

it('the arch shrinks on a short screen, never below its floor, and never grows', () => {
  const { fit } = callScreenSize;
  expect(fit.floor).toBeGreaterThan(0.5);
  expect(fit.rest + callScreenSize.arch.height).toBeLessThanOrEqual(callScreenSize.preview.height);
});

it('over() lays a translucent colour over the one under it', () => {
  expect(over('rgba(255, 255, 255, 0.5)', '#000000')).toBe('#808080');
  expect(over('#123456', '#ffffff')).toBe('#123456');
});
