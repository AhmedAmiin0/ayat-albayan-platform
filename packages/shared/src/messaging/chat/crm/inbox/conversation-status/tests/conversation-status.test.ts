import { describe, expect, it } from 'vitest';
import { CONVERSATION_STATUSES, type ConversationStatus } from '@ab/catalog';
import { nextStatus } from '../conversation-status';
import type { ConversationStatusEvent } from '../conversation-status.types';

const NOW = '2026-12-18T10:00:00.000Z';
const LATER = '2026-12-18T12:00:00.000Z';
const REFUSED = { ok: false, code: 'status_change_refused' };
const to = (status: ConversationStatus) => ({ ok: true, status });

const snooze = (until: string): ConversationStatusEvent => ({
  kind: 'snooze',
  until,
  server_now: NOW,
});

describe('nextStatus: messages move the status (the SQL trigger mirrors these four)', () => {
  it.each(CONVERSATION_STATUSES)('an inbound message makes %s pending', (from) => {
    expect(nextStatus(from, { kind: 'inbound' })).toEqual(to('pending'));
  });

  it.each(CONVERSATION_STATUSES)('an automated send leaves %s as it is', (from) => {
    expect(nextStatus(from, { kind: 'automated' })).toEqual(to(from));
  });

  it.each(CONVERSATION_STATUSES)('a backdated message leaves %s as it is', (from) => {
    expect(nextStatus(from, { kind: 'backdated' })).toEqual(to(from));
  });

  it('a staff reply opens a pending chat and leaves the others as they are', () => {
    expect(nextStatus('pending', { kind: 'outbound' })).toEqual(to('open'));
    expect(nextStatus('open', { kind: 'outbound' })).toEqual(to('open'));
    expect(nextStatus('snoozed', { kind: 'outbound' })).toEqual(to('snoozed'));
    expect(nextStatus('closed', { kind: 'outbound' })).toEqual(to('closed'));
  });
});

describe('nextStatus: the first message on a chat nobody closed (20261229000140)', () => {
  it('opens a chat born closed, as a brand-new chat is today', () => {
    expect(nextStatus('closed', { kind: 'first_message' })).toEqual(to('open'));
  });

  it.each(['open', 'pending', 'snoozed'] as const)('leaves a %s chat as it is', (from) => {
    expect(nextStatus(from, { kind: 'first_message' })).toEqual(to(from));
  });

  it('a staff reply still leaves a chat closed on purpose closed', () => {
    expect(nextStatus('closed', { kind: 'outbound' })).toEqual(to('closed'));
  });
});

describe('nextStatus: what staff do', () => {
  it.each(['open', 'pending', 'snoozed'] as const)('closes a %s chat', (from) => {
    expect(nextStatus(from, { kind: 'close' })).toEqual(to('closed'));
  });

  it('refuses to close a closed chat', () => {
    expect(nextStatus('closed', { kind: 'close' })).toEqual(REFUSED);
  });

  it.each(['open', 'pending'] as const)('snoozes a %s chat until a future time', (from) => {
    expect(nextStatus(from, snooze(LATER))).toEqual(to('snoozed'));
  });

  it.each(['snoozed', 'closed'] as const)('refuses to snooze a %s chat', (from) => {
    expect(nextStatus(from, snooze(LATER))).toEqual(REFUSED);
  });

  it.each([
    ['now', NOW],
    ['the past', '2026-12-18T09:59:59.000Z'],
    ['an unreadable time', 'soon'],
  ])('refuses a snooze until %s', (_label, until) => {
    expect(nextStatus('open', snooze(until))).toEqual(REFUSED);
  });

  it.each(['closed', 'snoozed'] as const)('reopens a %s chat', (from) => {
    expect(nextStatus(from, { kind: 'reopen' })).toEqual(to('open'));
  });

  it.each(['open', 'pending'] as const)('refuses to reopen a %s chat', (from) => {
    expect(nextStatus(from, { kind: 'reopen' })).toEqual(REFUSED);
  });

  it('wakes only a snoozed chat', () => {
    expect(nextStatus('snoozed', { kind: 'wake' })).toEqual(to('open'));
    for (const from of ['open', 'pending', 'closed'] as const)
      expect(nextStatus(from, { kind: 'wake' })).toEqual(REFUSED);
  });
});
