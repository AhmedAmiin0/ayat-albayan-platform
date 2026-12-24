import { t } from '@ab/mobile-kit';
import type { PickOptions } from '@/core/lib/receipts/pick-file.types';

/** What a lesson's file may be, and why its camera is needed. */
export const LESSON_PICK: PickOptions = {
  documents: ['application/pdf', 'audio/*', 'image/*'],
  camera: { rationale: t.lessonFiles.cameraRationale, confirm: t.inbox.composer.takePhoto },
};
