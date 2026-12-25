import { MESSAGE_STATUSES } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import {
  BROADCAST_OUTCOMES,
  broadcastOutcomeOf,
  isBroadcastRow,
  PEOPLE_STATES,
  STOP_REASONS,
} from '..';

const sent = (status: (typeof MESSAGE_STATUSES)[number], over = {}) =>
  broadcastOutcomeOf({
    state: 'queued',
    message: { status, error_code: null, attempts: 1, ...over },
  });

describe('the outcome of a campaign person (rule 13)', () => {
  it.each([
    ['queued', 'queued'],
    ['sent', 'sent'],
    ['sent_manually', 'sent'],
    ['delivered', 'delivered'],
    ['read', 'read'],
    ['failed', 'failed'],
  ] as const)('a message %s reads %s', (status, outcome) => {
    expect(sent(status)).toBe(outcome);
  });

  it('every message status has an outcome', () => {
    for (const status of MESSAGE_STATUSES) expect(BROADCAST_OUTCOMES).toContain(sent(status));
  });

  it.each(['uncertain', 'crm_uncertain'])('failed %s may have arrived: uncertain', (code) => {
    expect(sent('failed', { error_code: code })).toBe('uncertain');
  });

  it('expired after a try may have gone: uncertain; untried it surely did not', () => {
    expect(sent('failed', { error_code: 'expired', attempts: 1 })).toBe('uncertain');
    expect(sent('failed', { error_code: 'expired', attempts: 0 })).toBe('failed');
  });

  it('a row its owner dropped reads stopped, never failed', () => {
    expect(sent('failed', { error_code: 'dropped', attempts: 0 })).toBe('stopped');
  });

  it('a person without a row reads its own state', () => {
    for (const state of PEOPLE_STATES) {
      const out = broadcastOutcomeOf({ state, message: null });
      expect(out).toBe(state === 'queued' ? 'queued' : state);
    }
  });

  it('a stopped or left-out person keeps that word whatever its old row says', () => {
    const message = { status: 'sent' as const, error_code: null, attempts: 1 };
    expect(broadcastOutcomeOf({ state: 'stopped', message })).toBe('stopped');
    expect(broadcastOutcomeOf({ state: 'left_out', message: null })).toBe('left_out');
  });
});

describe('the stop reasons', () => {
  it('know a person who left the audience after the start', () => {
    expect(STOP_REASONS).toContain('left_audience');
  });
});

describe('isBroadcastRow', () => {
  it('reads origin_kind only', () => {
    expect(isBroadcastRow({ origin_kind: 'broadcast' })).toBe(true);
    expect(isBroadcastRow({ origin_kind: 'automation' })).toBe(false);
    expect(isBroadcastRow({ origin_kind: null })).toBe(false);
    expect(isBroadcastRow({})).toBe(false);
  });
});
