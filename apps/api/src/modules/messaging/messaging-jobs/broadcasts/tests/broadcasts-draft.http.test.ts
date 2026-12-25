import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { broadcastsApp, switchOn, type BroadcastsApp } from './broadcasts.fakes';
import { B1, draftRecord, SENDER } from './broadcasts.mocks';

const ONE = `/crm/broadcasts/${B1}`;
const VIEW = 'b7100000-0000-4000-8000-000000000009';

describe('a campaign draft', () => {
  let t: BroadcastsApp;
  beforeAll(async () => {
    t = await broadcastsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    switchOn(t, true);
  });

  it('POST makes an empty draft on the default sender: 201 with its id', async () => {
    t.reads.defaultSender.mockResolvedValue(SENDER);
    const res = await t.call({ method: 'POST', url: '/crm/broadcasts', body: {} });
    expect([res.statusCode, res.json()]).toEqual([201, { id: B1 }]);
    expect(t.broadcasts.create).toHaveBeenCalledWith({
      by: expect.any(String),
      write: { sender_key: SENDER },
    });
  });

  it('a draft of picked people keeps them as its audience, families left out', async () => {
    const ids = ['b7200000-0000-4000-8000-000000000001'];
    await t.call({ method: 'POST', url: '/crm/broadcasts', body: { contact_ids: ids } });
    expect(t.broadcasts.create).toHaveBeenCalledWith(
      expect.objectContaining({
        write: expect.objectContaining({
          audience: {
            source: { kind: 'people', contact_ids: ids },
            include: { families: false, never_wrote: false },
          },
        }),
      }),
    );
  });

  it("a copy keeps a view audience only when the view is the copier's own", async () => {
    const audience = {
      source: { kind: 'view', view_id: VIEW },
      include: { families: false, never_wrote: false },
    };
    t.broadcasts.one.mockResolvedValue(draftRecord({ audience }));
    t.broadcasts.create.mockResolvedValue(B1);
    t.broadcasts.ownView.mockResolvedValueOnce(null);
    await t.call({ method: 'POST', url: '/crm/broadcasts', body: { copy_of: B1 } });
    const made = (write: object) =>
      expect.objectContaining({ write: expect.objectContaining(write) });
    expect(t.broadcasts.create).toHaveBeenNthCalledWith(1, made({ audience: null, copy_of: B1 }));
    t.broadcasts.ownView.mockResolvedValueOnce({});
    await t.call({ method: 'POST', url: '/crm/broadcasts', body: { copy_of: B1 } });
    expect(t.broadcasts.create).toHaveBeenNthCalledWith(2, made({ audience }));
  });

  it('PATCH of a started campaign is 409 not_draft; of an old version 409 stale', async () => {
    t.broadcasts.one.mockResolvedValueOnce(draftRecord({ state: 'running' }));
    const started = await t.call({ method: 'PATCH', url: ONE, body: { version: 1, name: 'x' } });
    expect([started.statusCode, started.json().code]).toEqual([409, 'not_draft']);
    t.broadcasts.one.mockResolvedValueOnce(draftRecord({ version: 2 }));
    const stale = await t.call({ method: 'PATCH', url: ONE, body: { version: 1, name: 'x' } });
    expect([stale.statusCode, stale.json().code]).toEqual([409, 'stale']);
  });

  it('a fixed text with a number is refused before anything is written', async () => {
    const body = { version: 1, params: { 1: { source: 'text', value: 'خصم ٥٠' } } };
    const res = await t.call({ method: 'PATCH', url: ONE, body });
    expect(res.statusCode).toBe(400);
    expect(t.broadcasts.patchDraft).not.toHaveBeenCalled();
  });

  it("another person's view is 404; a view with a search is 400 view_not_usable", async () => {
    const body = { version: 1, audience: { source: { kind: 'view', view_id: VIEW } } };
    const mine = await t.call({ method: 'PATCH', url: ONE, body });
    expect([mine.statusCode, mine.json().code]).toEqual([404, 'view_not_found']);
    t.broadcasts.ownView.mockResolvedValue({ view: 'all', q: 'أحمد' });
    const wide = await t.call({ method: 'PATCH', url: ONE, body });
    expect([wide.statusCode, wide.json().code]).toEqual([400, 'view_not_usable']);
    expect(t.broadcasts.patchDraft).not.toHaveBeenCalled();
  });

  it('a saved draft answers its detail with server_now', async () => {
    t.broadcasts.patchDraft.mockResolvedValue(B1);
    t.broadcasts.one.mockResolvedValue(draftRecord({ name: 'عرض', version: 2 }));
    const res = await t.call({ method: 'PATCH', url: ONE, body: { version: 1, name: 'عرض' } });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ name: 'عرض', version: 2, server_now: expect.any(String) });
  });
});
