import { describe, expect, it } from 'vitest';
import {
  broadcastAudienceSchema,
  broadcastDetailSchema,
  broadcastParamsSchema,
  broadcastRowSchema,
  broadcastStartSchema,
} from '..';

const ID = '5ab16fa7-2e13-4153-a2d3-6f708192a3b4';
const row = {
  id: ID,
  name: 'حملة',
  state: 'running',
  wait_reason: null,
  held_reason: null,
  template_key: 'offer',
  starts_at: null,
  started_at: '2027-01-02T08:00:00Z',
  finished_at: null,
  people_total: 3,
  outcomes: { sent: 2 },
  version: 2,
  created_at: '2027-01-02T07:00:00Z',
};

describe('campaign requests are strict, answers grow', () => {
  it('a request with an extra key is refused', () => {
    const start = { version: 1, seen: { total: 2, left_out: {} } };
    expect(broadcastStartSchema.safeParse(start).success).toBe(true);
    expect(broadcastStartSchema.safeParse({ ...start, force: true }).success).toBe(false);
    const people = { source: { kind: 'people', contact_ids: [ID] } };
    expect(broadcastAudienceSchema.safeParse(people).success).toBe(true);
    const wide = { source: { kind: 'people', contact_ids: [ID], everyone: true } };
    expect(broadcastAudienceSchema.safeParse(wide).success).toBe(false);
  });

  it('an answer with an extra key is read', () => {
    expect(broadcastRowSchema.safeParse({ ...row, new_field: 1 }).success).toBe(true);
  });

  it('an unknown state word reads closed, never running', () => {
    expect(broadcastRowSchema.parse({ ...row, state: 'archived' }).state).toBe('done');
  });

  it('no audience kind means everyone; repeated people are refused', () => {
    expect(broadcastAudienceSchema.safeParse({ source: { kind: 'all' } }).success).toBe(false);
    const twice = { source: { kind: 'people', contact_ids: [ID, ID] } };
    expect(broadcastAudienceSchema.safeParse(twice).success).toBe(false);
  });

  it('the ticks are off unless set', () => {
    const parsed = broadcastAudienceSchema.parse({
      source: { kind: 'group', group: 'trial_attended' },
    });
    expect(parsed.include).toEqual({ families: false, never_wrote: false });
  });

  it('a detail with an audience it cannot read keeps the rest', () => {
    const detail = {
      ...row,
      sender_key: null,
      params: {},
      audience: { source: { kind: 'future' } },
      per_minute: 20,
      day_cap: 250,
      left_out: { stopped: 1 },
      tests_sent: 0,
      last_test_at: null,
      copy_of: null,
      server_now: '2027-01-02T08:00:00Z',
    };
    expect(broadcastDetailSchema.parse(detail).audience).toBeNull();
  });
});

describe('fixed texts carry no number of any script (rule 2)', () => {
  it.each(['خصم 50', 'خصم ٥٠', 'خصم ۵۰', '2x'])('%s is refused', (value) => {
    expect(broadcastParamsSchema.safeParse({ 1: { source: 'text', value } }).success).toBe(false);
  });

  it('words and a first name with its fallback pass', () => {
    const params = {
      1: { source: 'first_name', fallback: 'أخي الكريم' },
      2: { source: 'text', value: 'الحلقات المسائية' },
    };
    expect(broadcastParamsSchema.safeParse(params).success).toBe(true);
    const noFallback = { 1: { source: 'first_name' } };
    expect(broadcastParamsSchema.safeParse(noFallback).success).toBe(false);
  });
});
