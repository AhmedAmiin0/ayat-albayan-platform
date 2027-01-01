import { counted } from '@ab/core';
import { t } from '@ab/mobile-kit';

const LEFT = t.courseCard.left;

const leftWords = (left: number): string => (left === 0 ? LEFT.zero : counted(LEFT, left));

/** The lessons left in her package; nothing without a package. */
export const lessonsLeft = (left: number | null): string => (left === null ? '' : leftWords(left));

export const chooseLabel = (name: string): string =>
  t.genderRule.chooseWomanFor.replace('{name}', name);
