import type { MushafPage } from '@ab/shared/mushaf';
import type { MushafFilesPort } from '../pages';

/** A tiny valid page file for `page`. */
export const aPageFile = (page: number): MushafPage => ({
  v: 1,
  p: page,
  b: [{ t: 'ayah', s: 2, a: 1, w: ['الم'] }],
});

/** Serves page files from memory and records every path read. */
export function fakeMushafFiles(serve: (path: string) => unknown = pathPage) {
  const reads: string[] = [];
  const files: MushafFilesPort = {
    json: async (path) => {
      reads.push(path);
      return serve(path);
    },
  };
  return { files, reads };
}

function pathPage(path: string): unknown {
  const page = Number(path.split('/').at(-1)?.replace('.json', ''));
  return aPageFile(page);
}
