import { anAutomation, aRun } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../../../core/http';
import {
  automationErrorKey,
  automationErrorText,
  automationQuery,
  automationRunsQuery,
  automationsKeys,
  automationsListQuery,
  automationsMutations,
  contactAutomationsQuery,
} from '../index';
import type { AutomationsCalls } from '../index';

const ID = 'a7000000-0000-4000-8000-000000000001';
const CONTACT = 'a7000000-0000-4000-8000-000000000002';

function calls(): AutomationsCalls {
  const one = anAutomation().build();
  return {
    list: vi.fn(async () => ({ items: [], server_now: one.server_now })),
    create: vi.fn(async () => one),
    read: vi.fn(async () => one),
    save: vi.fn(async () => one),
    publish: vi.fn(async () => one),
    setState: vi.fn(async () => one),
    test: vi.fn(async () => ({ run_id: ID })),
    runs: vi.fn(async () => ({ items: [aRun().build()], next_cursor: null })),
    contactOpen: vi.fn(async () => ({ open: true })),
    contactStop: vi.fn(async () => ({ ended: 1 })),
  };
}

describe('the automations queries and writes (client-core)', () => {
  it('keys every read under one root', () => {
    for (const key of [
      automationsKeys.list(),
      automationsKeys.one(ID),
      automationsKeys.runs(ID, null),
    ])
      expect(key.slice(0, 2)).toEqual(['crm', 'automations']);
  });

  it('reads the list, one automation, its runs and a contact’s open runs', async () => {
    const c = calls();
    await automationsListQuery(c).queryFn();
    await automationQuery(c, ID).queryFn();
    await automationRunsQuery(c, { id: ID, state: null }).queryFn({ pageParam: undefined });
    await contactAutomationsQuery(c, CONTACT).queryFn();
    expect(c.runs).toHaveBeenCalledWith({ id: ID, query: {} });
    expect(c.contactOpen).toHaveBeenCalledWith(CONTACT);
  });

  it('pages the run log by its cursor', () => {
    const q = automationRunsQuery(calls(), { id: ID, state: 'ended' });
    expect(q.getNextPageParam({ items: [], next_cursor: 'x' })).toBe('x');
    expect(q.getNextPageParam({ items: [], next_cursor: null })).toBeUndefined();
  });

  it('a switch or a publish makes the list and that automation stale; a stop the contact', () => {
    const m = automationsMutations(calls());
    const ask = { id: ID, body: { from: 'off' as const, to: 'on' as const, version: 1 } };
    expect(m.setState.staleKeys(ask)).toEqual([automationsKeys.list(), automationsKeys.one(ID)]);
    expect(m.contactStop.staleKeys(CONTACT)).toEqual([automationsKeys.contact(CONTACT)]);
  });

  it('names a refusal by its code; anything else is generic, no answer is offline', () => {
    const err = (status: number, code: string) => new ApiError(status, { code });
    expect(automationErrorKey(err(409, 'stale'))).toBe('stale');
    expect(automationErrorKey(err(409, 'not_team'))).toBe('not_team');
    expect(automationErrorKey(err(409, 'follow_ups_active'))).toBe('followUpsActive');
    expect(automationErrorKey(err(500, 'boom'))).toBe('generic');
    expect(automationErrorKey(new TypeError('Failed to fetch'))).toBe('offline');
  });

  it('picks the words of a refusal from the app’s own words', () => {
    const words = {
      errors: {
        stale: 's',
        state_changed: 'c',
        no_version: 'v',
        not_team: 't',
        already_running: 'r',
        generic: 'g',
      },
      followUpsActive: 'f',
      offline: 'o',
    };
    expect(automationErrorText(null, words)).toBeNull();
    expect(automationErrorText(new ApiError(409, { code: 'follow_ups_active' }), words)).toBe('f');
    expect(automationErrorText(new TypeError('x'), words)).toBe('o');
  });
});
