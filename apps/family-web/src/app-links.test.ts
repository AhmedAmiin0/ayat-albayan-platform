import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { assetLinksJson } from '@ab/shared';
import { describe, expect, it } from 'vitest';

// vitest runs from apps/family-web; Caddy serves this file as is (docs/72 Part 6).
const FILE = join(process.cwd(), 'public', '.well-known', 'assetlinks.json');
const HOST = 'family.ayatalbayan.com';

describe('public/.well-known/assetlinks.json', () => {
  it('matches the links table for family.ayatalbayan.com: run `pnpm links:assetlinks` when it drifts', () => {
    const written: unknown = JSON.parse(readFileSync(FILE, 'utf8'));
    const expected: unknown = JSON.parse(assetLinksJson(HOST));
    expect(written, 'stale assetlinks.json: run `pnpm links:assetlinks`').toEqual(expected);
  });

  it('lists the family app', () => {
    const text = readFileSync(FILE, 'utf8');
    expect(text).toContain('com.ayatalbayan.family');
    expect(text.includes('com.ayatalbayan.admin')).toBe(false);
  });
});
