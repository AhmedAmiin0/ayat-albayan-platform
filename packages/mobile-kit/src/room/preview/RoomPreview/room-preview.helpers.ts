import { t } from '../../../lib/i18n/i18n';

export const R = t.mobileRoom;

/**
 * The camera shrinks to this first; then the preview scrolls (large text, a short phone). A notice
 * takes more of it, so that the buttons under the camera stay nearer.
 */
export const cameraMin = (notice: boolean): number => (notice ? 96 : 160);
