import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrationPath } from '@/common/db/repo-paths.test-util';

// Migration 20261231000500 read as text: no database in unit tests (the SQL specs run in CI).
const sql = readFileSync(migrationPath('20261231000500_crm_answers.sql'), 'utf8');
const code = sql
  .split('\n')
  .filter((l) => !l.trim().startsWith('--'))
  .join('\n');
const flat = code.replace(/\s+/g, ' ');
const fnNames = [
  'crm_ai_knowledge_find(text, int)',
  'crm_answers_chat_kind(uuid)',
  'crm_ai_answers_purge()',
  'crm_ai_answers_use(timestamptz, timestamptz)',
];

describe('migration 20261231000500: the answers tables', () => {
  it('is additive: new tables and functions only, with a manual rollback', () => {
    expect(sql).toContain('MANUAL ROLLBACK');
    const drops = code.match(/\bdrop \w+( if exists)? [\w.]+/gi) ?? [];
    expect(drops).toEqual(['drop trigger if exists crm_ai_knowledge_updated_at']);
    expect(code).not.toMatch(/\b(truncate|delete from)\b/i);
    expect(code).not.toMatch(/create extension/i);
    expect(code).not.toMatch(/alter table public\.(?!crm_ai_)/i);
  });

  it('turns RLS on for both tables and grants nothing to anon or authenticated', () => {
    for (const t of ['crm_ai_knowledge', 'crm_ai_answers']) {
      expect(code).toContain(`alter table public.${t} enable row level security;`);
      expect(code).toContain(`revoke all on table public.${t} from public, anon, authenticated;`);
    }
    expect(code).not.toMatch(/create policy/i);
  });

  it('keeps the knowledge sizes and searches the stored Arabic fold, gin-indexed', () => {
    expect(code).toMatch(/char_length\(btrim\(title\)\) between 1 and 120/);
    expect(code).toMatch(/char_length\(btrim\(body\)\) between 1 and 8000/);
    expect(code).toMatch(/generated always as \([\s\S]*?public\.search_fold\(/);
    expect(code).not.toMatch(/create (or replace )?function public\.search_fold/);
    expect(code).toMatch(/using gin \(search\)/);
    expect(code.indexOf("then 'teacher'")).toBeLessThan(code.indexOf("then 'family'"));
  });

  it('records each answer once per request id with its mode and state checks', () => {
    expect(code).toMatch(/mode text not null check \(mode in \('try', 'draft', 'auto'\)\)/);
    expect(code).toMatch(
      /state text not null check \(state in \('shown', 'sent', 'changed', 'refused', 'handed_over'\)\)/,
    );
    expect(code).toMatch(/unique \(request_id\)/);
  });

  it.each(fnNames)('%s is a definer with an empty search path, for the service role only', (fn) => {
    const name = fn.split('(')[0] ?? fn;
    const body = new RegExp(`function public\\.${name}\\([\\s\\S]*?\\$\\$;`).exec(code)?.[0] ?? '';
    expect(body).toMatch(/security definer/);
    expect(body).toMatch(/set search_path = ''/);
    expect(flat).toContain(
      `revoke execute on function public.${fn} from public, anon, authenticated;`,
    );
    expect(code).toContain(`grant execute on function public.${fn} to service_role;`);
  });

  it('the search is bounded, and the purge empties texts after 90 days and keeps the counts', () => {
    expect(code).toMatch(/limit least\(greatest\(coalesce\(p_limit, 3\), 1\), 5\)/);
    const purge = /function public\.crm_ai_answers_purge\(\)[\s\S]*?\$\$;/.exec(code)?.[0] ?? '';
    expect(purge).toMatch(/set text = null/);
    expect(purge).toMatch(/interval '90 days'/);
    expect(purge).not.toMatch(/tokens_(in|out)\s*=/);
  });
});
