import arBundle from '@ab/shared/i18n/ar.json';
import { t } from '@ab/mobile-kit';

/** The suggestion templates, read per call (t can be overridden after boot). */
export const words = () => t.reports.v2.suggest;
// A sent report stores untouched suggestions in Arabic (the bundle, or its overrides).
export const storedWords = () => [arBundle.reports.v2.suggest, t.reports.v2.suggest];
