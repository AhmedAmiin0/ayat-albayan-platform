import { describe, expect, it } from 'vitest';
import type { WhatsappEnv } from '@/config/env/env';
import { threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import {
  familyFields,
  lastExtras,
  lastMessageFields,
  tryAfterWindow,
} from '@/modules/messaging/inbox/threads/thread-view.fields';

const KAPSO: WhatsappEnv = {
  provider: 'kapso',
  apiKey: 'k',
  base: 'http://kapso.test',
  version: 'v21.0',
  phoneNumberId: 'p',
  wabaId: 'w',
};
const CRM: WhatsappEnv = { provider: 'crm', base: 'http://crm.test', apiKey: 'k' };

describe('lastMessageFields', () => {
  it('fills the nullable last-message fields with their defaults', () => {
    const row = threadRow({
      phone_e164: null,
      last_message_id: null,
      last_direction: null,
      last_status: null,
      last_message_at: null,
    });
    expect(lastMessageFields(row)).toMatchObject({
      phone_e164: '',
      last_message_id: '',
      last_direction: 'inbound',
      last_status: 'delivered',
      last_message_at: '',
    });
  });

  it('keeps a set value and the body of a plain message', () => {
    const row = threadRow({ last_status: 'read', last_body: 'hello' });
    expect(lastMessageFields(row)).toMatchObject({ last_status: 'read', last_body: 'hello' });
  });
});

describe('lastExtras', () => {
  it('adds only what is set', () => {
    expect(lastExtras({ last_note: null })).toEqual({});
    expect(lastExtras({ last_note: 'deleted', last_unsupported: true })).toEqual({
      last_unsupported: true,
      last_note: 'deleted',
    });
  });
});

describe('tryAfterWindow', () => {
  it('only on a Kapso chat line with a usable choice', () => {
    expect(tryAfterWindow(KAPSO, 'template')).toEqual({
      try_after_window: true,
      reopen_choice: 'template',
    });
    expect(tryAfterWindow(KAPSO, null)).toEqual({});
    expect(tryAfterWindow(KAPSO, undefined)).toEqual({});
    expect(tryAfterWindow(CRM, 'template')).toEqual({});
    expect(tryAfterWindow(null, 'template')).toEqual({});
  });
});

describe('familyFields', () => {
  it('none without a guardian, whatever the tag', () => {
    const tag = { badge: 'subscribed' as const, unpaid: true, ring: null };
    expect(familyFields(null, tag)).toEqual({
      subscribed: false,
      badge: null,
      unpaid: false,
      ring: null,
    });
  });

  it('a guardian without tags gets the none badge', () => {
    expect(familyFields('g1', null)).toEqual({
      subscribed: false,
      badge: 'none',
      unpaid: false,
      ring: null,
    });
  });

  it('a subscribed guardian is subscribed and keeps the tag', () => {
    const tag = { badge: 'subscribed' as const, unpaid: true, ring: null };
    expect(familyFields('g1', tag)).toMatchObject({ subscribed: true, unpaid: true });
  });
});
