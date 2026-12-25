import { describe, expect, it } from 'vitest';
import { functionBody, migration } from '@/common/db/migration-text.test-util';

const cards = migration('20261230000140_deal_cards.sql');
const writes = migration('20261230000150_deal_writes.sql');
const manage = migration('20261230000160_pipeline_manage.sql');
const flat = (sql: string, fn: string): string => functionBody(sql, fn).replace(/\s+/g, ' ');

const WRITES = {
  '20261230000150_deal_writes.sql': [
    'crm_deal_event',
    'crm_deal_stage_lock',
    'crm_deal_create',
    'crm_deal_move',
    'crm_deal_update',
  ],
  '20261230000160_pipeline_manage.sql': [
    'crm_pipeline_save',
    'crm_stage_save',
    'crm_pipeline_shift',
    'crm_stage_shift',
    'crm_pipeline_archive',
    'crm_stage_archive',
  ],
} as const;

describe('migration 20261230000140: the deal board read', () => {
  const body = flat(cards.sql, 'crm_deal_cards');

  it('reads only the asked stage in the base query of a stage page', () => {
    const live = body.slice(body.indexOf('with live as'), body.indexOf('), seen as'));
    expect(live).toContain('and (p_stage is null or d.stage_id = p_stage)');
  });

  it('words the number, the channel and the names only of the rows it answers', () => {
    const numbered = body.slice(body.indexOf('with live as'), body.indexOf('), numbered as'));
    expect(numbered).not.toContain('contact_identities');
    expect(numbered).not.toContain('public.conversations');
    expect(body.slice(body.indexOf('from numbered x'))).toContain('limit case when');
    expect(body).toContain("set jit = 'off'");
  });

  it('reads the deals of one contact by its index in the contact panel', () => {
    expect(flat(cards.sql, 'crm_deals_of_conversation')).toContain(
      'where d.contact_id = v_contact',
    );
  });

  it('needs both parts of a page mark', () => {
    expect(body).toContain('if (p_after_at is null) <> (p_after_id is null) then raise exception');
  });

  it('hides a title that is a number without inbox.read, on the board and the panel', () => {
    expect(body).toContain('public.crm_pipeline_name(p.title, v_read)');
    expect(flat(cards.sql, 'crm_deals_of_conversation')).toContain(
      'public.crm_pipeline_name(d.title, v_read)',
    );
  });
});

describe('migrations 20261230000150 and 160: locks', () => {
  it('locks the live pipeline, then the live stage, for every deal write', () => {
    const lock = flat(writes.sql, 'crm_deal_stage_lock');
    const pipeline = lock.indexOf('from public.pipelines p where p.id = p_pipeline');
    expect(pipeline).toBeGreaterThan(-1);
    expect(lock.indexOf('from public.pipeline_stages s')).toBeGreaterThan(pipeline);
    for (const fn of ['crm_deal_create', 'crm_deal_move']) {
      expect(flat(writes.sql, fn)).toContain('public.crm_deal_stage_lock(');
    }
  });

  it('archives a stage under its pipeline lock first, in the same order', () => {
    const archive = flat(manage.sql, 'crm_stage_archive');
    const pipeline = archive.indexOf('from public.pipelines p where p.id = v_pipeline for share');
    expect(pipeline).toBeGreaterThan(-1);
    expect(archive.indexOf('s.archived_at is null for update')).toBeGreaterThan(pipeline);
  });

  it('waits at most 3 s for a lock in every function that writes', () => {
    for (const [file, fns] of Object.entries(WRITES)) {
      const { sql } = migration(file);
      for (const fn of fns) {
        const head = sql.slice(sql.indexOf(`function public.${fn}(`));
        expect([fn, head.slice(0, head.indexOf('$$'))]).toEqual([
          fn,
          expect.stringContaining("set lock_timeout = '3s'"),
        ]);
      }
    }
  });
});
