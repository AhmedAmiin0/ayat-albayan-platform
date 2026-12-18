import { pageMarksRoutes } from '@ab/shared';
import type { PageMarksKeys } from './page-marks.types';

/** The list route's own key: `all` reaches every lesson's book marks, `of` one lesson's. */
export const pageMarksKeys: PageMarksKeys = pageMarksRoutes.list.key;
