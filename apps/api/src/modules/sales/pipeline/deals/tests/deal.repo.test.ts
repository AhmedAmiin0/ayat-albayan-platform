import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { DealRepo } from '@/modules/sales/pipeline/deals/deal.repo';

const ASK = {
  ...{ viewer: 'v', pipeline: 'p', mode: 'all' as const, owner: null, stage: null },
  ...{ after: null, limit: 10, deal: null },
};
const done = { outcome: 'ok', deal_id: 'd', stage_id: 's' };
const gone = { outcome: 'not_found', deal_id: null, stage_id: null };
const on = (fn: string, ...results: FakeResult[]) => {
  const t = fakeDb({ [`rpc:${fn}`]: results });
  return { repo: new DealRepo(t.db), asked: () => t.calls.flatMap((c) => c.args) };
};

describe('DealRepo reads, always as the viewer', () => {
  it('cards: the board without a cursor, a page from its cursor', async () => {
    const { repo, asked } = on('crm_deal_cards', { data: [] }, { data: [] });
    expect(await repo.cards(ASK)).toEqual([]);
    await repo.cards({ ...ASK, stage: 's', after: { at: 'then', id: 'd' } });
    expect(asked()[0]).toMatchObject({ p_viewer: 'v', p_after_at: null, p_after_id: null });
    expect(asked()[1]).toMatchObject({ p_stage: 's', p_after_at: 'then', p_after_id: 'd' });
  });

  it('the deals of a chat, and the contacts a deal may name', async () => {
    const chat = on('crm_deals_of_conversation', { data: [] });
    expect(await chat.repo.ofChat('v', 'c')).toEqual([]);
    expect(chat.asked()).toEqual([{ p_viewer: 'v', p_conversation: 'c' }]);
    const found = on('crm_deal_contacts', { data: [] });
    expect(await found.repo.contacts('v', 'سا')).toEqual([]);
    expect(found.asked()).toEqual([{ p_viewer: 'v', p_q: 'سا' }]);
  });
});

describe('DealRepo writes', () => {
  it('create, move and update answer what became of the deal', async () => {
    const made = on('crm_deal_create', { data: [done] });
    const create = { viewer: 'v', pipeline: 'p', stage: 's', contact: 'c', title: 'صفقة' };
    expect(await made.repo.create(create)).toEqual(done);
    expect(made.asked()[0]).toMatchObject({ p_contact: 'c', p_title: 'صفقة' });
    const moved = on('crm_deal_move', { data: [done] });
    expect(await moved.repo.move({ viewer: 'v', deal: 'd', from: 's', to: 's2' })).toEqual(done);
    expect(moved.asked()).toEqual([{ p_viewer: 'v', p_deal: 'd', p_from: 's', p_to: 's2' }]);
    const named = on('crm_deal_update', { data: [done] });
    const update = { viewer: 'v', deal: 'd', title: null, archive: true };
    expect(await named.repo.update(update)).toEqual(done);
    expect(named.asked()[0]).toMatchObject({ p_title: null, p_archive: true });
  });

  it('no row means the viewer has no such deal; a failed write is an error', async () => {
    const { repo } = on('crm_deal_move', { data: [] }, { error: PG_ERRORS.other });
    const ask = { viewer: 'v', deal: 'd', from: 's', to: 's2' };
    expect(await repo.move(ask)).toEqual(gone);
    expect(await answerOfRejection(repo.move(ask))).toMatchObject({ status: 500 });
  });
});
