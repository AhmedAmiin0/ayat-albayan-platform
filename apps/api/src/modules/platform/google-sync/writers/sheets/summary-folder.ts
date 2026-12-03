import { folderIdIn } from '@ab/shared';

/** A name match whose row points at ANOTHER folder is the script's student: never overwrite it. */
export function isOtherFolder(cell: unknown, folderId: string): boolean {
  const found = folderIdIn(cell);
  return Boolean(found) && found !== folderId;
}
