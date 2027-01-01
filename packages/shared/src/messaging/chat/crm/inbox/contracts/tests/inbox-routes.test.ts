import { describe, expect, it } from 'vitest';
import { crmInboxReadRoutes, crmInboxWriteRoutes } from '../crm-inbox.routes';

const ID = '7d3f6a52-8f4e-4c55-9f0e-5a2b1c3d4e5f';
const routes = { ...crmInboxReadRoutes, ...crmInboxWriteRoutes };

describe('the crm inbox routes', () => {
  it('declares every method and path of the plan', () => {
    expect(Object.values(routes).map((r) => `${r.method} ${r.path}`)).toEqual([
      'GET /crm/inbox/conversations',
      'GET /crm/inbox/team',
      'GET /threads/:phone/conversation',
      'GET /crm/inbox/conversations/:id',
      'GET /crm/inbox/conversations/:id/notes',
      'POST /crm/inbox/conversations/:id/claim',
      'POST /crm/inbox/conversations/:id/assign',
      'POST /crm/inbox/conversations/:id/status',
      'POST /crm/inbox/conversations/:id/notes',
      'POST /crm/inbox/conversations/:id/read',
      'POST /crm/inbox/conversations/:id/viewing',
      'PUT /crm/inbox/availability',
    ]);
  });

  it('guards each write by its key', () => {
    expect(crmInboxWriteRoutes.claim.permissions).toEqual(['inbox.claim']);
    expect(crmInboxWriteRoutes.assign.permissions).toEqual(['inbox.assign']);
    expect(crmInboxWriteRoutes.status.permissions).toEqual(['inbox.close']);
    expect(crmInboxWriteRoutes.addNote.permissions).toEqual(['inbox.notes']);
    expect(crmInboxReadRoutes.team.permissions).toEqual(['inbox.assign']);
  });

  it('answers the marks with no body', () => {
    expect(crmInboxWriteRoutes.read.response).toBe('empty');
    expect(crmInboxWriteRoutes.viewing.response).toBe('empty');
  });

  it('takes a row id in the path and refuses anything else', () => {
    const params = crmInboxReadRoutes.state.params;
    expect(params.parse({ id: ID })).toEqual({ id: ID });
    expect(params.safeParse({ id: '+966598917071' }).success).toBe(false);
  });
});
