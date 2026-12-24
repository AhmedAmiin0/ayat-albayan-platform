import { dealContactsSchema, dealsOfChatSchema } from '@ab/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fresh, pipelineApp, USERS, type PipelineApp } from './pipeline.fakes';
import { CHAT, CONTACT, DEAL, PIPE, STAGE } from './deal-row.builder';

// docs/77-crm-pipeline-plan «Custom pipelines and deals»: the contact panel's deals and the deal
// dialog's contact search. Visibility is SQL's: the API passes the viewer and reads no contacts
// switch, so both work with crm_contacts_enabled off.

describe('GET /crm/pipeline/deals and /crm/pipeline/contacts', () => {
  let t: PipelineApp;
  beforeAll(async () => {
    t = await pipelineApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.keys.clear();
    fresh(t, { pipeline: true, inbox: true, contacts: false, source: 'custom' });
  });

  it('lists the chat contact’s deals with their pipeline, stage, owner and server_now', async () => {
    t.deals.ofChat.mockResolvedValue([
      {
        ...{ deal_id: DEAL, pipeline_id: PIPE, pipeline_name: 'مسار الباقات' },
        ...{ stage_id: STAGE, stage_name: 'تواصل أول', title: 'باقة', owner_id: USERS.sales.id },
      },
    ]);
    t.repo.names.mockResolvedValue([{ id: USERS.sales.id, full_name: 'سلمى' }]);
    const url = `/crm/pipeline/deals?conversation=${CHAT}`;
    const res = await t.call({ method: 'GET', url, token: 'sales' });
    const body = dealsOfChatSchema.parse(res.json());
    expect(body.items).toEqual([
      {
        deal_id: DEAL,
        pipeline: { id: PIPE, name: 'مسار الباقات' },
        stage: { id: STAGE, name: 'تواصل أول' },
        title: 'باقة',
        owner: { id: USERS.sales.id, name: 'سلمى' },
      },
    ]);
    expect(t.deals.ofChat).toHaveBeenCalledWith(USERS.sales.id, CHAT);
  });

  it('searches contacts with the contacts switch off and passes the viewer to SQL', async () => {
    t.deals.contacts.mockResolvedValue([
      { contact_id: CONTACT, name: 'عميل تجريبي', phone: '+966500006502', owner_id: null },
      { contact_id: DEAL, name: null, phone: null, owner_id: null },
    ]);
    const res = await t.call({
      method: 'GET',
      url: '/crm/pipeline/contacts?q=%20abc%20',
      token: 'sales',
    });
    expect(res.statusCode).toBe(200);
    expect(dealContactsSchema.parse(res.json()).items).toEqual([
      { id: CONTACT, name: 'عميل تجريبي', phone: '+966500006502' },
      { id: DEAL, name: null, phone: null },
    ]);
    expect(t.deals.contacts).toHaveBeenCalledWith(USERS.sales.id, 'abc');
  });

  it('an empty search asks SQL with an empty text', async () => {
    await t.call({ method: 'GET', url: '/crm/pipeline/contacts' });
    expect(t.deals.contacts).toHaveBeenCalledWith(USERS.admin.id, '');
  });

  it('the contact search needs pipeline.move', async () => {
    t.keys.set(USERS.sales.id, ['pipeline.read', 'contacts.read']);
    const res = await t.call({ method: 'GET', url: '/crm/pipeline/contacts', token: 'sales' });
    expect(res.statusCode).toBe(403);
    expect(t.deals.contacts).not.toHaveBeenCalled();
  });
});
