import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { crmContactsApp, switches, type CrmContactsApp } from './crm-contacts.fakes';
import { C1, C2, FIELD, LIST, TAG, VIEW } from './crm-contacts.rows';

const ONE = `/crm/contacts/${C1}`;
const IMPORT = `/crm/contact-imports/${C1}`;
const bulk = { ids: [C1], tag_id: TAG };
const ROUTES = [
  { method: 'GET', url: '/crm/contacts' },
  { method: 'GET', url: '/crm/contacts/counts' },
  { method: 'GET', url: '/crm/contacts/people' },
  { method: 'GET', url: ONE },
  { method: 'POST', url: '/crm/contacts', body: { phone: '+966500000101' } },
  { method: 'PATCH', url: ONE, body: { name: 'x' } },
  { method: 'POST', url: `${ONE}/tags/${TAG}` },
  { method: 'DELETE', url: `${ONE}/tags/${TAG}` },
  { method: 'PUT', url: `${ONE}/fields/${FIELD}`, body: { value: 'x' } },
  { method: 'GET', url: '/crm/tags' },
  { method: 'POST', url: '/crm/tags', body: { name: 'x' } },
  { method: 'PATCH', url: `/crm/tags/${TAG}`, body: { name: 'x' } },
  { method: 'GET', url: '/crm/fields' },
  { method: 'POST', url: '/crm/fields', body: { name: 'x', kind: 'text' } },
  { method: 'PATCH', url: `/crm/fields/${FIELD}`, body: { name: 'x' } },
  { method: 'GET', url: '/crm/contact-views' },
  { method: 'POST', url: '/crm/contact-views', body: { name: 'x', filters: {} } },
  { method: 'PATCH', url: `/crm/contact-views/${VIEW}`, body: { name: 'x' } },
  { method: 'DELETE', url: `/crm/contact-views/${VIEW}` },
  { method: 'POST', url: '/crm/contacts/bulk/tag', body: bulk },
  { method: 'POST', url: '/crm/contacts/bulk/untag', body: bulk },
  { method: 'POST', url: '/crm/contacts/bulk/assign', body: { ids: [C1], profile_id: null } },
  { method: 'POST', url: '/crm/contacts/bulk/list', body: { ids: [C1], list_id: LIST } },
  { method: 'POST', url: '/crm/contacts/merge', body: { kept_id: C1, merged_id: C2 } },
  {
    method: 'POST',
    url: '/crm/contact-imports',
    body: { file_name: 'a.csv', data_base64: 'YQ==' },
  },
  { method: 'PUT', url: IMPORT, body: { mapping: [{ kind: 'phone' }] } },
  { method: 'POST', url: `${IMPORT}/run` },
  { method: 'GET', url: IMPORT },
  { method: 'GET', url: `${IMPORT}/invalid.csv` },
] as const;

describe('the contacts routes with crm_contacts_enabled off', () => {
  let t: CrmContactsApp;
  beforeAll(async () => {
    t = await crmContactsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    switches(t, { contacts: false, inbox: true });
  });

  it.each(ROUTES)('$method $url answers 404 crm_section_off and reads nothing', async (r) => {
    const res = await t.call({ ...r });
    expect([res.statusCode, res.json().code]).toEqual([404, 'crm_section_off']);
    for (const repo of [t.contacts, t.parts, t.writes, t.tags, t.fields, t.views, t.imports])
      for (const fn of Object.values(repo)) expect(fn).not.toHaveBeenCalled();
  });

  it('answers once the section is on', async () => {
    switches(t, { contacts: true });
    expect((await t.call({ method: 'GET', url: '/crm/contacts' })).statusCode).toBe(200);
  });
});
