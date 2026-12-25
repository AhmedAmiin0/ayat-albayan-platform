import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JOIN_ROLES } from '@ab/schedule';
import { SETTING_DEFAULTS } from '@ab/settings';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';

// The counting itself runs against Postgres in e2e/tests/teaching/classroom-agora.sql.spec.ts.
const sql = readFileSync(join(MIGRATIONS_DIR, '20261229000710_classroom_agora.sql'), 'utf8');
const code = sql.replace(/^\s*--.*$/gm, '');

const wordsOf = (check: RegExp): string[] =>
  [...(check.exec(code)?.[1] ?? '').matchAll(/'([a-z]+)'/g)].map(([, word = '']) => word);

describe('migration classroom_agora', () => {
  it('seeds the limit with the registry default, never over a stored choice', () => {
    const hours = SETTING_DEFAULTS.classroom_agora_hours;
    expect(code).toContain(`('classroom_agora_hours', '${hours}'::jsonb)`);
    expect(code).toContain('on conflict (key) do nothing');
  });

  it.each(['server', 'opened_on'])('room_servers.%s also takes agora', (column) => {
    expect(wordsOf(new RegExp(`check \\(${column} in \\(([^)]*)\\)\\) not valid`))).toEqual([
      'cloud',
      'local',
      'agora',
    ]);
    expect(code).toContain(`validate constraint room_servers_${column}_check`);
  });

  it('a seat takes every join role, and its screen the two kinds', () => {
    expect(wordsOf(/check \(role in \(([^)]*)\)\)/)).toEqual([...JOIN_ROLES]);
    expect(wordsOf(/check \(screen_kind in \(([^)]*)\)\)/)).toEqual(['screen', 'board']);
  });

  it('only the API reads the tables and the function', () => {
    expect(code).toContain('alter table public.agora_seats enable row level security');
    expect(code).toContain('alter table public.agora_stays enable row level security');
    expect(code).toMatch(
      /revoke all on public\.agora_seats, public\.agora_stays from anon, authenticated/,
    );
    expect(code).toMatch(/agora_usage\(\) from public, anon, authenticated/);
    expect(code).toContain('grant execute on function public.agora_usage() to service_role');
    expect(code).not.toMatch(/create policy/i);
  });

  it('is expand-only: a lock timeout, a manual rollback, no data dropped', () => {
    expect(code).toContain("set local lock_timeout = '5s'");
    expect(sql).toContain('MANUAL ROLLBACK');
    expect(code).not.toMatch(/\b(drop (?!constraint)|truncate|delete from)\b/i);
  });
});
