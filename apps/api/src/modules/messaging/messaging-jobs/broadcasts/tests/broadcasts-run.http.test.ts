import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { broadcastsApp, switchOn, type BroadcastsApp } from './broadcasts.fakes';
import { B1, draftRecord, SENDER } from './broadcasts.mocks';

const ONE = `/crm/broadcasts/${B1}`;
const ready = draftRecord({ sender_key: SENDER, template_key: 'offer' });
const template = {
  key: 'offer',
  meta_name: 'offer',
  body_ar: 'السلام عليكم',
  params: [],
  number_ids: [SENDER],
};
const seen = { total: 2, left_out: { stopped: 1 } };

describe('starting, moving and testing a campaign', () => {
  let t: BroadcastsApp;
  beforeAll(async () => {
    t = await broadcastsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    switchOn(t, true);
    t.broadcasts.one.mockResolvedValue(ready);
    t.reads.templates.mockResolvedValue([template]);
    t.run.move.mockResolvedValue({
      data: { changed: true, state: 'running', version: 2 },
      error: null,
    });
  });

  it('a start sends the counts the person saw and kicks the job: 202', async () => {
    const res = await t.call({ method: 'POST', url: `${ONE}/start`, body: { version: 1, seen } });
    expect([res.statusCode, res.json()]).toEqual([202, { state: 'running', version: 2 }]);
    expect(t.run.move).toHaveBeenCalledWith(
      expect.objectContaining({ from: 'draft', to: 'running', version: 1, seen }),
    );
    expect(t.job.kick).toHaveBeenCalled();
  });

  it('a changed count is 409 estimate_changed with the new counts; nothing starts', async () => {
    const details = JSON.stringify({ total: 3, left_out: {} });
    t.run.move.mockResolvedValue({
      data: null,
      error: { code: 'P0001', message: 'estimate_changed', details },
    });
    t.reads.preview.mockResolvedValue({
      total: 3,
      left_out: {},
      counts_only: false,
      sample_name: null,
    });
    const res = await t.call({ method: 'POST', url: `${ONE}/start`, body: { version: 1, seen } });
    expect([res.statusCode, res.json().code]).toEqual([409, 'estimate_changed']);
    expect(res.json()).toMatchObject({ total: 3 });
    expect(t.job.kick).not.toHaveBeenCalled();
  });

  it('a template not approved on the sender: 409 template_not_ready, no move', async () => {
    t.reads.templates.mockResolvedValue([
      { ...template, number_ids: ['b7100000-0000-4000-8000-000000000099'] },
    ]);
    const res = await t.call({ method: 'POST', url: `${ONE}/start`, body: { version: 1, seen } });
    expect([res.statusCode, res.json().code]).toEqual([409, 'template_not_ready']);
    expect(t.run.move).not.toHaveBeenCalled();
  });

  it('a busy sender for «now»: 409 sender_busy', async () => {
    t.run.move.mockResolvedValue({ data: { changed: false, code: 'sender_busy' }, error: null });
    const res = await t.call({ method: 'POST', url: `${ONE}/start`, body: { version: 1, seen } });
    expect([res.statusCode, res.json().code]).toEqual([409, 'sender_busy']);
  });

  it('a stale move is 409 state_changed with the state now', async () => {
    t.run.move.mockResolvedValue({
      data: { changed: false, code: 'state_changed', state: 'held', version: 4 },
      error: null,
    });
    const res = await t.call({
      method: 'POST',
      url: `${ONE}/move`,
      body: { from: 'running', to: 'paused', version: 3 },
    });
    expect([res.statusCode, res.json()]).toMatchObject([
      409,
      { code: 'state_changed', state: 'held', version: 4 },
    ]);
  });

  it('a person never holds or ends a campaign by hand', async () => {
    for (const to of ['held', 'done'])
      expect(
        (
          await t.call({
            method: 'POST',
            url: `${ONE}/move`,
            body: { from: 'running', to, version: 3 },
          })
        ).statusCode,
      ).toBe(400);
    expect(t.run.move).not.toHaveBeenCalled();
  });

  it('a resume kicks the job', async () => {
    await t.call({
      method: 'POST',
      url: `${ONE}/move`,
      body: { from: 'held', to: 'running', version: 3 },
    });
    expect(t.job.kick).toHaveBeenCalled();
  });

  it('a second copy within a minute is 429 test_too_soon', async () => {
    t.run.test.mockResolvedValue({ ok: false, code: 'test_too_soon' });
    const res = await t.call({ method: 'POST', url: `${ONE}/test` });
    expect([res.statusCode, res.json().code]).toEqual([429, 'test_too_soon']);
  });

  it('with the switch off the three writes are 404 and write nothing', async () => {
    switchOn(t, false);
    for (const url of [`${ONE}/start`, `${ONE}/move`, `${ONE}/test`])
      expect((await t.call({ method: 'POST', url, body: {} })).statusCode).toBe(404);
    expect(t.run.move).not.toHaveBeenCalled();
    expect(t.run.test).not.toHaveBeenCalled();
  });
});
