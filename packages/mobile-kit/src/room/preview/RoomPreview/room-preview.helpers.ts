import { z } from 'zod';
import { t } from '../../../lib/i18n/i18n';
import { previewState, type PreviewState } from '../../state/preview';

export const R = t.mobileRoom;

/**
 * The camera shrinks to this first; then the preview scrolls (large text, a short phone). A notice
 * takes more of it, so that the buttons under the camera stay nearer.
 */
export const cameraMin = (notice: boolean): number => (notice ? 96 : 160);

const lines = z.record(previewState, z.string()).readonly();

/** What stands in the picture's place; read when it shows, after the admins' overrides. */
export function cameraLine(state: PreviewState): string {
  const { cam, permission, preview } = t.mobileRoom;
  return lines.decode({
    off: preview.camOff,
    opening: cam.opening,
    on: '',
    failed: cam.failedPreview,
    refused: permission.camBlockedIos,
  })[state];
}
