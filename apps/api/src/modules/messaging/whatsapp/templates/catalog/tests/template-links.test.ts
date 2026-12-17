import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { linkRowOf, type LinkAudience } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// docs/72 Part 6: the URL buttons of the Meta templates keep their approved hosts, so every
// production button the migrations define must sit in the links table with its audience.
const BUTTON = /"url": "(https:\/\/[a-z.-]*ayatalbayan\.com\/[^"]*\{\{1\}\})"/g;

const buttons = (): string[] => {
  const sql = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .map((f) => readFileSync(join(MIGRATIONS_DIR, f), 'utf8'));
  return [...new Set(sql.flatMap((s) => [...s.matchAll(BUTTON)].map((m) => m[1] ?? '')))].sort();
};

const filled = (url: string): string => url.replace('{{1}}', 'Ab12Cd34Ef');

const AUDIENCES: Record<string, LinkAudience> = {
  'https://api.ayatalbayan.com/join/{{1}}': 'staff',
  'https://api.ayatalbayan.com/meet/{{1}}': 'shared',
  'https://app.ayatalbayan.com/feedback/{{1}}': 'customer',
  'https://app.ayatalbayan.com/join/{{1}}': 'shared',
  'https://app.ayatalbayan.com/l/{{1}}': 'shared',
  'https://app.ayatalbayan.com/report/{{1}}': 'customer',
  'https://app.ayatalbayan.com/teacher-report/{{1}}': 'staff',
};

describe('template URL buttons against the links table', () => {
  it('finds every production button the migrations define', () => {
    expect(buttons()).toEqual(Object.keys(AUDIENCES).sort());
  });

  it('gives each button its audience', () => {
    for (const url of buttons()) {
      expect(linkRowOf(filled(url))?.audience, url).toBe(AUDIENCES[url]);
    }
  });

  it('matches no row for a button outside the table', () => {
    expect(linkRowOf(filled('https://app.ayatalbayan.com/unknown/{{1}}'))).toBeNull();
  });
});
