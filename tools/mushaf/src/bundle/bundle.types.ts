import type { MushafPage } from '@ab/shared/mushaf';

/** One generated set, in memory: the files of `/mushaf/<set>/` by name. */
export interface MushafBundle {
  set: string;
  pages: MushafPage[];
  files: ReadonlyMap<string, Buffer>;
}
