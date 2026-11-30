import { describe, expect, it } from 'vitest';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import { meetingInviteCalls } from '..';

const ID = '00000000-0000-4000-8000-000000000001';
const INVITEE = '00000000-0000-4000-8000-000000000002';
const REQ = '00000000-0000-4000-8000-0000000000cc';
const view = {
  id: INVITEE,
  kind: 'staff',
  display_name: 'مريم',
  channel: 'in_app',
  status: 'sent',
  error_code: null,
  sent_at: null,
};
const result = { ...view, link: null, invitation_text: null };

describe('meetingInviteCalls (R-MEET-01..03)', () => {
  it('searches the invitee options and leaves out an empty search', async () => {
    const option = { kind: 'student', id: ID, name: 'ليلى', code: 'AB-0001' };
    const api = answeringCall([option]);
    await expect(meetingInviteCalls(api.call).options('ل ي')).resolves.toEqual([option]);
    await meetingInviteCalls(api.call).options('');
    expect(api.reads().map(({ path }) => path)).toEqual([
      '/meetings/invitee-options?q=%D9%84%20%D9%8A',
      '/meetings/invitee-options',
    ]);
  });

  it('reschedules and cancels by the meeting id', async () => {
    const api = answeringCall(undefined);
    await meetingInviteCalls(api.call).update({ id: ID, body: { title: 'جديد' } });
    await meetingInviteCalls(api.call).cancel(ID);
    expect(api.writes()).toEqual([
      { method: 'PATCH', path: `/meetings/${ID}`, body: { title: 'جديد' } },
      { method: 'POST', path: `/meetings/${ID}/cancel` },
    ]);
  });

  it('lists, adds and resends invitees and refuses an unknown status', async () => {
    const api = answeringCall([view]);
    const calls = meetingInviteCalls(api.call);
    await expect(calls.invitees(ID)).resolves.toEqual([view]);
    api.answer('POST', `/meetings/${ID}/invitees`, [result]);
    const invitees = [{ kind: 'phone' as const, phone: '+201000000105' }];
    await expect(calls.add({ id: ID, invitees })).resolves.toEqual([result]);
    const path = `/meetings/${ID}/invitees/${INVITEE}/resend`;
    api.answer('POST', path, result);
    await calls.resend({ meetingId: ID, inviteeId: INVITEE, clientRequestId: REQ });
    expect(api.requests()).toEqual([
      { method: 'GET', path: `/meetings/${ID}/invitees` },
      { method: 'POST', path: `/meetings/${ID}/invitees`, body: { invitees } },
      { method: 'POST', path, body: { clientRequestId: REQ } },
    ]);
    const bad = answeringCall([{ ...view, status: 'lost' }]);
    await expect(meetingInviteCalls(bad.call).invitees(ID)).rejects.toThrow();
  });
});
