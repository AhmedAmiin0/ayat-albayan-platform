import { z } from 'zod';

// WCAG 2.x contrast in sRGB. A translucent `rgba(…)` foreground or fill is first laid over the
// opaque colour under it, as the eye sees it.
const channel = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const rgbaSchema = z.tuple([z.number(), z.number(), z.number(), z.number()]);
type Rgba = z.infer<typeof rgbaSchema>;
const RGBA = /^rgba\(([^)]+)\)$/;

function hexRgba(hex: string): Rgba {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
}

function rgbaOf(colour: string): Rgba {
  const inside = RGBA.exec(colour)?.[1];
  return inside === undefined ? hexRgba(colour) : rgbaSchema.parse(inside.split(',').map(Number));
}

/** `top` laid over the opaque `under`: the opaque colour seen, as `#rrggbb`. */
export function over(top: string, under: string): string {
  const [r, g, b, a] = rgbaOf(top);
  const base = rgbaOf(under);
  const mix = [r, g, b].map((v, i) => Math.round(v * a + (base[i] ?? 0) * (1 - a)));
  return `#${mix.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function luminance(colour: string): number {
  const [r, g, b] = rgbaOf(colour);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(a: string, b: string): number {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
