import { lintCode } from '@ab/config/oxlint/testing';
import { describe, expect, it } from 'vitest';
import api from './lint.blocks.mjs';

const DB_IMPORT = "import { DB } from './db.module.js';\nexport { DB };\n";
const BANNED = 'Data access: inject DB in a *.repo.ts repository.';

/** How many times the api's own lint blocks ban the DB client in each of `files`. */
function dbBans(files) {
  const code = Object.fromEntries(files.map((file) => [file, DB_IMPORT]));
  const found = lintCode({ blocks: api.blocks, files: code });
  return files.map((file) => found.filter((d) => d.file === file && d.message === BANNED).length);
}

describe('api lint blocks: the DB client only in repositories', () => {
  it('bans it in a *.queries.ts file and in a service, allows it in a *.repo.ts', () => {
    const files = [
      'src/modules/a/b/b.queries.ts',
      'src/modules/a/b/b.service.ts',
      'src/modules/a/b/b.repo.ts',
    ];
    expect(dbBans(files)).toEqual([1, 1, 0]);
  });
});
