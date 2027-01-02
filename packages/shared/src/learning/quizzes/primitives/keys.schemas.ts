import { id } from '@ab/core';
import { ayahKey, wordKey } from '../../../schedule/mushaf';

/**
 * The names a quiz stores. Two spellings of one word (`1:2:4` and `1:2:04`) would be two marks of
 * one mistake, and two choices a child cannot tell apart, so only the shortest one is taken.
 */
export const ayahRef = ayahKey.regex(/^[1-9]\d*:[1-9]\d*$/);
export const wordRef = wordKey.regex(/^[1-9]\d*:[1-9]\d*:[1-9]\d*$/);
export const mediaRef = id().toLowerCase();
