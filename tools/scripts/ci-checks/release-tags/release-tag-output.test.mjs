// The release job's later steps (the APK upload) need the tag the run created, none for a re-run.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { main } from './release-tag.mjs';

const sha = (c) => c.repeat(40);
const NOON = new Date('2026-11-21T12:00:00Z');
const apk = {
  KIND: 'apk',
  SHA: sha('a'),
  PROFILE: 'preview',
  VERSION: '0.8.0',
  GITHUB_RUN_NUMBER: '250',
  GITHUB_SERVER_URL: 'https://github.com',
  GITHUB_REPOSITORY: 'o/r',
  GITHUB_RUN_ID: '9',
};
const gh = (lines) => (args) => (args[0] === 'api' ? lines.join('\n') : '');
const outputFile = () => join(mkdtempSync(join(tmpdir(), 'tag-out-')), 'output');

test('a created tag is written to GITHUB_OUTPUT as tag=<name>', () => {
  const GITHUB_OUTPUT = outputFile();
  main({ ...apk, GITHUB_OUTPUT }, { gh: gh([]), now: NOON });
  assert.equal(readFileSync(GITHUB_OUTPUT, 'utf8'), 'tag=mobile-v0.8.0-b250\n');
});

test('a commit that already has its tag writes no output, so nothing is uploaded', () => {
  const GITHUB_OUTPUT = outputFile();
  main({ ...apk, GITHUB_OUTPUT }, { gh: gh([`mobile-v0.8.0-b249 ${sha('a')}`]), now: NOON });
  assert.equal(existsSync(GITHUB_OUTPUT), false);
});

test('without GITHUB_OUTPUT the release is still created', () => {
  assert.doesNotThrow(() => main(apk, { gh: gh([]), now: NOON }));
});
