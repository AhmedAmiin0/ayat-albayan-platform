import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { configValue } from '../testing/config-toml.ts';
import { compose, ROOT, setFile, setFiles, versions } from '../testing/set.ts';

const tagOf = (image: string): string => /:([^@]+)@/.exec(image)?.[1] ?? '';

test('the versions file is the only source: every image comes from it', () => {
  const asked = Object.values(compose.services).map(({ image }) => image);
  assert.deepEqual(
    asked.sort(),
    Object.keys(versions)
      .map((name) => `\${${name}:?}`)
      .sort(),
  );
});

test('no other file of the set holds a number of an image', () => {
  const NUMBER = /\b(?:supabase|postgrest|envoyproxy)\/[\w-]+:|@sha256:/;
  const others = setFiles().filter((file) => file !== 'versions.env');
  assert.deepEqual(
    others.filter((file) => NUMBER.test(setFile(file))),
    [],
  );
  assert.match(versions.SET_AUTH, NUMBER);
});

test('the sign-in number is the one of the weekly restore', () => {
  const start = readFileSync(join(ROOT, 'tools/scripts/storage/database/restore/start.sh'), 'utf8');
  assert.equal(tagOf(versions.SET_AUTH), /^AUTH_VERSION=(\S+)$/m.exec(start)?.[1]);
});

test('Postgres has the major of config.toml', () => {
  assert.equal(tagOf(versions.SET_POSTGRES).split('.')[0], String(configValue('db.major_version')));
});
