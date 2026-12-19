import { callScreenSize, shape } from '@ab/catalog';
import { z } from 'zod';
import { endSignSchema, textDirSchema } from './join-slider.schemas';
import type { SlideReach } from './JoinSlider.types';

/** Letting go past this share of the travel answers. */
const ANSWER_SHARE = 0.8;
/** Before the track is measured, this many pt toward the end answers. */
const UNMEASURED = 150;

export const END_SIGN = z.record(textDirSchema, endSignSchema).readonly().decode({
  rtl: -1,
  ltr: 1,
});

const { knob, sliderPad } = callScreenSize;

export function travelOf(trackWidth: number): number {
  return Math.max(trackWidth - knob - 2 * sliderPad - 2 * shape.stroke.thin, 0);
}

/** The knob's translateX for a finger moved `dx`: toward the end only, at most the travel. */
export function knobOffset(dx: number, reach: SlideReach): number {
  const along = Math.min(Math.max(dx * reach.sign, 0), reach.travel);
  // `|| 0`: at rest it is 0, never -0 (RTL multiplies by -1).
  return along * reach.sign || 0;
}

export function slideAnswers(dx: number, reach: SlideReach): boolean {
  const needed = reach.travel > 0 ? reach.travel * ANSWER_SHARE : UNMEASURED;
  return dx * reach.sign >= needed;
}
