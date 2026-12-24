import { PAPER_MIMES } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import type { PickOptions } from '@/core/lib/receipts/pick-file.types';

const M = t.hr.phone.papers;

/** What a paper may be, and why its camera is needed. */
export const PAPER_PICK: PickOptions = {
  documents: [...PAPER_MIMES],
  camera: { rationale: M.cameraRationale, confirm: M.takePhoto },
};
