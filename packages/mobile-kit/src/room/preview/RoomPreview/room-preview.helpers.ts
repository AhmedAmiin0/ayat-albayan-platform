import type { PreviewState } from '../../state/preview';
import { t } from '../../../lib/i18n/i18n';

export const R = t.mobileRoom;

/**
 * The camera shrinks to this first; then the preview scrolls (large text, a short phone). A notice
 * takes more of it, so that the buttons under the camera stay nearer.
 */
export const cameraMin = (notice: boolean): number => (notice ? 96 : 160);

/** What stands in the picture's place; read when it shows, after the admins' overrides. */
export function cameraLine(state: PreviewState): string {
  const { cam, permission, preview } = t.mobileRoom;
  const lines: Record<PreviewState, string> = {
    off: preview.camOff,
    opening: cam.opening,
    on: '',
    failed: cam.failedPreview,
    refused: permission.camBlockedIos,
  };
  return lines[state];
}
