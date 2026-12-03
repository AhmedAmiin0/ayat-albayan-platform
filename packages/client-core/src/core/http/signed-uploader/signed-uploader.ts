import type { SignedUploadFn, SlotUpload } from './signed-uploader.types';

/**
 * The storage refused a file the API had signed. A refused sign request is not one: it stays the
 * API's own error, so each screen keeps the words it shows for that code.
 */
export class UploadError extends Error {
  readonly code = 'file_upload';
}

export function signedUploader(upload: SlotUpload): SignedUploadFn {
  return async ({ sign, file }) => {
    const signed = await sign();
    const { error } = await upload(signed, file);
    if (error) throw new UploadError(error.message);
    return signed.path;
  };
}
