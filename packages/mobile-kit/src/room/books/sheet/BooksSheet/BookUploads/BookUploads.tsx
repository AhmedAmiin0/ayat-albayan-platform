import { BookUploadRow } from './BookUploadRow';
import type { BookUploadsProps } from './BookUploads.types';
import { OwnUploads } from './OwnUploads';

/** The end of the books sheet for an uploading teacher: own uploads on their way, then the pick. */
export function BookUploads({ uploads, own, list, toLibrary }: BookUploadsProps) {
  if (!uploads) return null;
  return (
    <>
      <OwnUploads books={own} />
      <BookUploadRow ports={uploads} list={list} toLibrary={toLibrary} />
    </>
  );
}
