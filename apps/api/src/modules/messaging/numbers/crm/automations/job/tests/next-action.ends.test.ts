import { describe, expect, it } from 'vitest';
import { nextAction } from '@/modules/messaging/numbers/crm/automations/job/next-action';
import { aClaimedRun } from './claimed-run.builder';

const end = (reason: string) => ({ kind: 'end', reason });

describe('nextAction ends a run (docs/77-crm-automations-plan rule 10)', () => {
  it.each([
    {
      name: 'the section off',
      b: aClaimedRun().ctx({ sectionOn: false }),
      want: end('section_off'),
    },
    {
      name: 'the automation off',
      b: aClaimedRun().facts({ automation_state: 'off' }),
      want: end('turned_off'),
    },
    {
      name: 'the contact gone',
      b: aClaimedRun().facts({ contact_found: false }),
      want: end('contact_gone'),
    },
    { name: 'a marketing stop', b: aClaimedRun().facts({ stopped: true }), want: end('stopped') },
    {
      name: 'a staff message',
      b: aClaimedRun().facts({ staff_wrote: true }),
      want: end('staff_wrote'),
    },
    {
      name: 'the person wrote after the start',
      b: aClaimedRun().facts({ last_inbound_at: '2027-01-04T08:30:00.000Z' }),
      want: end('replied'),
    },
    {
      name: 'became a family',
      b: aClaimedRun().facts({ has_guardian: true }),
      want: end('became_family'),
    },
    {
      name: 'follow-ups paused',
      b: aClaimedRun().facts({ follow_up_paused: true }),
      want: end('paused_by_staff'),
    },
    {
      name: 'the follow-ups job would write to the lead',
      b: aClaimedRun().ctx({ followUpsOn: true }).facts({ lead_status: 'no_reply' }),
      want: end('follow_ups_active'),
    },
    {
      name: 'the actor disabled',
      b: aClaimedRun().facts({ on_by_active: false }),
      want: { kind: 'halt', reason: 'actor_gone' },
    },
  ])('$name', ({ b, want }) => {
    expect(nextAction(b.build())).toEqual(want);
  });

  it('keeps going for a family when families are included', () => {
    const b = aClaimedRun().facts({ has_guardian: true, include_families: true });
    expect(nextAction(b.build()).kind).toBe('advance');
  });

  it('lets the follow-ups job alone for a lead it does not write to', () => {
    const b = aClaimedRun().ctx({ followUpsOn: true }).facts({ lead_status: 'contacted' });
    expect(nextAction(b.build()).kind).toBe('advance');
  });

  it('a test run goes on while the automation is off, and its writer need not be on', () => {
    const b = aClaimedRun()
      .run({ is_test: true })
      .facts({ automation_state: 'off', on_by_active: false });
    expect(nextAction(b.build()).kind).toBe('advance');
  });

  it('the section off wins over everything else', () => {
    const b = aClaimedRun()
      .ctx({ sectionOn: false })
      .facts({ stopped: true, contact_found: false });
    expect(nextAction(b.build())).toEqual(end('section_off'));
  });
});
