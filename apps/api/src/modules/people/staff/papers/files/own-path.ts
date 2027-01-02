import { id } from '@ab/core';
import { PAPER_MIMES, storageKeyOf, storageProviderOf, storedPath } from '@ab/shared';
import { extFor, isPathOf } from '@/common/storage/storage.paths';
import type { SentFile } from './files.types';

const NAMES = new Set(PAPER_MIMES.map(extFor));

/** «{uuid}.{ext}», the only names a slot is signed for. */
const isSlotName = (name: string): boolean => {
  const [stem, ext = '', ...rest] = name.split('.');
  return rest.length === 0 && NAMES.has(ext) && id().safeParse(stem).success;
};

/** Whether this path can come from a slot of this member: their folder, and a slot's name. */
export function isOwnPath({ memberId, path }: SentFile): boolean {
  const key = storageKeyOf(path);
  const name = key.slice(memberId.length + 1);
  return (
    isPathOf(path, memberId) &&
    isSlotName(name) &&
    storedPath({ provider: storageProviderOf(path), key }) === path
  );
}
