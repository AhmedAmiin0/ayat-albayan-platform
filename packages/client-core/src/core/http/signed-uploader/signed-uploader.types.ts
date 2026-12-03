import type { SignedUpload } from '@ab/shared';
import type { SlotUploadResult, UploadFile } from '../signed-upload';

/** The app's slot upload (slotUploader over its own supabase-js client). */
export type SlotUpload = (signed: SignedUpload, file: UploadFile) => Promise<SlotUploadResult>;

/** The API call that signs this file's slot, and the file itself. */
export interface SignedUploadSpec {
  sign: () => Promise<SignedUpload>;
  file: UploadFile;
}

/** Signs, uploads and resolves the stored path the API will check again. */
export type SignedUploadFn = (spec: SignedUploadSpec) => Promise<string>;
