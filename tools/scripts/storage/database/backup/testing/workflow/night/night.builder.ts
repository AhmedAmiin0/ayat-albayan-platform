import type { Night, NightResult } from './night.types.ts';
import { play } from './night.ts';
import { jobOf } from '../workflow.ts';

/** What the switch says when all three stores are set up. */
export const ALL_SET = { 'switch.on': 'true', 'switch.minio': 'true', 'switch.second': 'true' };

const TOLD = {
  ...ALL_SET,
  'measure.mb': '204',
  'make.name': 'ayat-db-2026-12-23T0117Z',
  'fetched.name': 'ayat-db-2026-12-22T0117Z',
};

const played = (needs: Night['needs'], over: Night): NightResult =>
  play(jobOf('dump'), { needs, breaks: over.breaks ?? [], tells: { ...TOLD, ...over.tells } });

/** A start that makes a new dump. */
export const aDumpNight = (over: Night = {}): NightResult =>
  played({ 'plan.action': 'dump', 'plan.stores': '' }, over);

/** A start that brings the last file to the stores that missed it. */
export const aRefill = (stores: string, over: Night = {}): NightResult =>
  played({ 'plan.action': 'refill', 'plan.run': '7', 'plan.stores': stores }, over);
