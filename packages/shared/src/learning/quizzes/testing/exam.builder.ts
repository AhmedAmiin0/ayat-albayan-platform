import type { ExamPlace, ExamTap, PlaceState } from '../exam';
import { aTap } from './tap.builder';

type States = Readonly<Partial<Record<number, PlaceState>>>;

/** Numbered places, all heard but those named: `places(4, { 2: 'skipped' })`. */
export const places = (count: number, states: States = {}): ExamPlace[] =>
  Array.from({ length: count }, (_, i) => ({
    no: i + 1,
    range: null,
    state: states[i + 1] ?? 'heard',
  }));

type Counts = Readonly<Record<string, number>>;

/** `{ 2: { mistake: 3 } }`: three mistakes in the second place. */
export const tapsOf = (byPlace: Readonly<Record<number, Counts>>): ExamTap[] =>
  Object.entries(byPlace).flatMap(([no, counts]) =>
    Object.entries(counts).flatMap(([kind, count]) =>
      Array.from({ length: count }, () => aTap({ place_no: Number(no), kind, word: null })),
    ),
  );
