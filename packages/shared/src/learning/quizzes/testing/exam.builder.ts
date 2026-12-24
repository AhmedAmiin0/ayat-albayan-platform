import type { ExamPlace, ExamTap } from '../exam';
import { aTap } from './tap.builder';

/** Numbered places, those in `skipped` not heard. */
export const places = (count: number, skipped: readonly number[] = []): ExamPlace[] =>
  Array.from({ length: count }, (_, i) => ({
    no: i + 1,
    range: null,
    skipped: skipped.includes(i + 1),
  }));

type Counts = Readonly<Record<string, number>>;

/** `{ 2: { mistake: 3 } }`: three mistakes in the second place. */
export const tapsOf = (byPlace: Readonly<Record<number, Counts>>): ExamTap[] =>
  Object.entries(byPlace).flatMap(([no, counts]) =>
    Object.entries(counts).flatMap(([kind, count]) =>
      Array.from({ length: count }, () => aTap({ place_no: Number(no), kind, word: null })),
    ),
  );
