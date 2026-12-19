import type { CallPalette } from './call-screen.types';
import { palette, type ThemeName } from './theme';

// The lesson call screen over the lock screen (docs/79 §4, canvas boards StyleNight and
// StyleNightLight): its own grounds, since it shows before any app screen. Translucent values are
// the canvas's alpha over the ground; their contrast is checked laid over it (call-screen.test).
const L = palette.light;
const D = palette.dark;

const dark: CallPalette = {
  ground: D.brandTile,
  title: D.onLapis,
  body: L.leatherDeep,
  muted: L.leatherDeep,
  academy: L.goldSoft,
  gold: L.goldSoft,
  goldFaint: 'rgba(228, 201, 126, 0.45)',
  lanternGlow: D.goldOnCover,
  lanternBody: D.lapisHover,
  avatarFill: D.lapisHover,
  avatarRing: L.goldSoft,
  avatarHalo: 'rgba(228, 201, 126, 0.12)',
  avatarLetter: D.goldOnCover,
  pulse: L.goldSoft,
  arcade: 'rgba(228, 201, 126, 0.09)',
  liveDot: D.ok,
  liveGlow: 'rgba(126, 226, 166, 0.25)',
  chipFill: 'rgba(255, 255, 255, 0.1)',
  chipInk: L.lapisWash,
  chipEdge: 'rgba(228, 201, 126, 0.35)',
  track: 'rgba(255, 255, 255, 0.1)',
  trackEdge: 'rgba(228, 201, 126, 0.45)',
  slideInk: D.onLapis,
  shine: 'rgba(228, 201, 126, 0.3)',
  chevron: L.goldSoft,
  knob: L.goldSoft,
  knobIcon: D.brandTile,
  knobHalo: 'rgba(228, 201, 126, 0.2)',
  declineFill: L.badSolid,
  declineInk: L.onBad,
  declineEdge: L.badSolid,
};

const light: CallPalette = {
  ground: L.margin,
  title: L.coverInk,
  body: L.ink2,
  muted: L.ink3,
  academy: L.coverInk,
  gold: L.gold,
  goldFaint: 'rgba(183, 137, 31, 0.45)',
  lanternGlow: L.goldSoft,
  lanternBody: L.page,
  avatarFill: L.page,
  avatarRing: L.gold,
  avatarHalo: 'rgba(183, 137, 31, 0.12)',
  avatarLetter: L.coverInk,
  pulse: L.lapis,
  arcade: 'rgba(183, 137, 31, 0.16)',
  liveDot: L.ok,
  liveGlow: 'rgba(21, 128, 61, 0.18)',
  chipFill: L.lapisWash,
  chipInk: L.coverInk,
  chipEdge: L.goldSoft,
  track: L.page,
  trackEdge: L.goldSoft,
  slideInk: L.ink,
  shine: 'rgba(183, 137, 31, 0.22)',
  chevron: L.gold,
  knob: L.lapis,
  knobIcon: L.onLapis,
  knobHalo: 'rgba(4, 120, 87, 0.14)',
  declineFill: L.badSoft,
  declineInk: L.bad,
  declineEdge: L.bad,
};

export const callScreen: Record<ThemeName, CallPalette> = { dark, light };

/** The approved board's measures, pt: the arch box, the avatar inside it and the slider. */
export const callScreenSize = {
  preview: { width: 390, height: 844 },
  arch: { width: 230, height: 300 },
  avatar: 112,
  avatarTop: 176,
  letter: 44,
  halo: 6,
  lantern: { left: 85, top: 22, width: 60, height: 82 },
  slider: 76,
  sliderPad: 6,
  knob: 64,
  liveDot: 8,
  liveHalo: 16,
  rahl: { width: 26, height: 22 },
  chevrons: { width: 40, height: 24 },
  handset: 28,
  hangUp: 20,
  arcade: { height: 140, step: 44 },
  /**
   * The board's height without the arch (`rest`, at font scale 1): a shorter screen scales the
   * arch down to fit, never below `floor`, so the decline pill and the footnote stay on screen.
   */
  fit: { rest: 430, floor: 0.55 },
} as const;

/** Loop timings (ms) and ranges; every one stops under Reduce Motion. */
export const callScreenMotion = {
  pulse: { ms: 2200, delay: 1100, scale: 1.8, opacity: 0.5 },
  nudge: { ms: 900, distance: 14 },
  swing: { ms: 2800, degrees: 6 },
  glow: { ms: 1200, low: 0.35, high: 0.8 },
  shine: { ms: 2600 },
} as const;
