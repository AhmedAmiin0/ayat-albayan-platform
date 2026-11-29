import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkAreas } from './areas.mjs';

const area = { paths: ['apps/x/'], specs: ['x.spec.ts'] };

test('a well-formed areas map comes back as it is', () => {
  const map = { areas: { inbox: area }, developOnly: [], note: 'kept' };
  assert.equal(checkAreas(map), map);
});

test('a missing or empty areas map throws «no areas»', () => {
  assert.throws(() => checkAreas(null), /e2e\/areas\.json: no areas/);
  assert.throws(() => checkAreas({ developOnly: [] }), /: no areas/);
  assert.throws(() => checkAreas({ areas: {}, developOnly: [] }), /: no areas/);
});

test('an area without paths or specs, or with a blank entry, is named', () => {
  const noSpecs = { areas: { inbox: { paths: ['a/'] } }, developOnly: [] };
  assert.throws(() => checkAreas(noSpecs), /area «inbox» needs paths and specs/);
  const blank = { areas: { chat: { paths: [''], specs: ['c.spec.ts'] } }, developOnly: [] };
  assert.throws(() => checkAreas(blank), /area «chat» needs paths and specs/);
  assert.throws(() => checkAreas({ areas: { x: null }, developOnly: [] }), /area «x»/);
});

test('developOnly must be a list of strings', () => {
  assert.throws(() => checkAreas({ areas: { inbox: area } }), /developOnly must be a list/);
  const bad = { areas: { inbox: area }, developOnly: [1] };
  assert.throws(() => checkAreas(bad), /developOnly must be a list/);
});
