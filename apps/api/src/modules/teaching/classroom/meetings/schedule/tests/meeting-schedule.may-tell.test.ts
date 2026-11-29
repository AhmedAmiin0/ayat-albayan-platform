import { describe, expect, it } from 'vitest';
import { MEETING_ID } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import {
  OPEN_PHONE,
  stored,
} from '@/modules/teaching/classroom/meetings/invites/meeting-invites.fakes';
import { mayTell } from '@/modules/teaching/classroom/meetings/schedule/meeting-schedule.rules';

const row = (status: 'window_closed' | 'sent' | 'failed', phone: string | null = OPEN_PHONE) =>
  stored({
    meeting_id: MEETING_ID,
    kind: 'phone',
    phone_e164: phone,
    display_name: 'ولي أمر',
    channel: 'whatsapp',
    status,
  });

describe('mayTell', () => {
  it('reaches a family whose invitation found the window closed', () => {
    expect(mayTell(row('window_closed'), new Set())).toBe(true);
  });

  it('reaches a family one of whose texts went out, whatever a later resend did', () => {
    expect(mayTell(row('failed'), new Set([OPEN_PHONE]))).toBe(true);
  });

  it('never reaches a family that never got the invitation', () => {
    expect(mayTell(row('failed'), new Set(['+201000000999']))).toBe(false);
    expect(mayTell(row('sent', null), new Set([OPEN_PHONE]))).toBe(false);
  });
});
