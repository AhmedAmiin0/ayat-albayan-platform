import { wordMarksRoutes } from '@ab/shared/mushaf';
import type { WordMarksKeys } from './word-marks.types';

/** The list route's own key: `all` reaches every lesson's marks, `of` one lesson's. */
export const wordMarksKeys: WordMarksKeys = wordMarksRoutes.list.key;
