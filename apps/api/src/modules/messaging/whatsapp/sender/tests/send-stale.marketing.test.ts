import { describe, expect, it } from 'vitest';
import { staleDrop } from '@/modules/messaging/whatsapp/sender/send-stale';

// A follow-up to a person with an open marketing stop is stale at send time (the worker fills
// marketing_stopped from the stop list), as a lead's own pause is today.
const followUp = (marketing_stopped?: boolean) => ({
  template_key: 'follow_up_slots',
  dedup_key: null,
  lesson_id: null,
  lead_id: 'lead-1',
  lesson: null,
  expires_at: null,
  lead: {
    status: 'no_reply' as const,
    follow_up_paused: false,
    last_inbound_at: null,
    created_at: '2026-12-01T00:00:00Z',
  },
  ...(marketing_stopped === undefined ? {} : { marketing_stopped }),
});

describe('staleDrop and the marketing stop list', () => {
  it('a follow-up to a stopped person is stale', () => {
    expect(staleDrop(followUp(true))).toEqual({ code: 'stale', text: 'marketing stopped' });
  });

  it('without a stop, or unknown, the follow-up goes as today', () => {
    expect(staleDrop(followUp(false))).toBeNull();
    expect(staleDrop(followUp())).toBeNull();
  });

  it.each(['lesson_reminder_24h', 'booking_confirmation', 'report_ready', 'renewal_due'])(
    '%s never reads the stop',
    (template_key) => {
      expect(staleDrop({ ...followUp(true), template_key, lead_id: null })).toBeNull();
    },
  );
});
