import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SendGate, TemplatesRepo } from '@/modules/messaging/whatsapp';
import { RenewalTemplates } from '@/modules/finance/stripe/renewals/send';

const LINK = {
  key: 'academy_package_renewal_link_v1',
  body_ar: 'انتهت باقة {{1}} ({{2}})، {{3}}: {{4}} شكرًا.',
  buttons: [] as unknown[],
};
const FINISHED = {
  key: 'package_finished',
  body_ar: 'انتهت باقة {{1}}.',
  buttons: [] as unknown[],
};
const OPEN = { open: true, automaticOn: true };

/** `rows` are the templates a send may use now (the approved ones). */
function setup(rows: object[] = [LINK, FINISHED], switches = async () => OPEN) {
  return new RenewalTemplates(
    { sendable: async () => rows } as unknown as TemplatesRepo,
    { switches: vi.fn(switches) } as unknown as SendGate,
  );
}

beforeEach(() => {
  vi.stubEnv('STRIPE_ENABLED', 'true');
  vi.stubEnv('STRIPE_API_KEY', 'rk_test_abc123');
  vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_test0123456789');
  vi.stubEnv('FEATURE_STRIPE', 'test');
});
afterEach(() => vi.unstubAllEnvs());

describe('RenewalTemplates.ready', () => {
  it('nothing stands in the way', async () => {
    expect(await setup().ready()).toEqual([]);
  });

  it.each(['STRIPE_ENABLED', 'STRIPE_API_KEY', 'STRIPE_WEBHOOK_SECRET'])(
    'payments_off without %s: a family could not pay, or its payment would not be recorded',
    async (key) => {
      vi.stubEnv(key, '');
      expect(await setup().ready()).toEqual(['payments_off']);
    },
  );

  it('link_template when it is not approved', async () => {
    expect(await setup([FINISHED]).ready()).toEqual(['link_template']);
  });

  it.each([
    ['a blank fewer', 'انتهت باقة {{1}} ({{2}}): {{3}}'],
    ['a blank more', 'انتهت باقة {{1}} ({{2}})، {{3}}: {{4}} {{5}}'],
  ])('link_template when its text has %s', async (_why, body_ar) => {
    expect(await setup([{ ...LINK, body_ar }, FINISHED]).ready()).toEqual(['link_template']);
  });

  it('link_template when a button waits for a value; a button with a fixed address is fine', async () => {
    const button = (url: string) => [{ type: 'url', text: 'الدفع', url }];
    const open = { ...LINK, buttons: button('https://pay.test.example/{{1}}') };
    const fixed = { ...LINK, buttons: button('https://pay.test.example/') };
    expect(await setup([open, FINISHED]).ready()).toEqual(['link_template']);
    expect(await setup([fixed, FINISHED]).ready()).toEqual([]);
  });

  it('finished_template when it is not approved, or asks for more than the name', async () => {
    const more = { ...FINISHED, body_ar: 'انتهت باقة {{1}} يوم {{2}}.' };
    expect(await setup([LINK]).ready()).toEqual(['finished_template']);
    expect(await setup([LINK, more]).ready()).toEqual(['finished_template']);
  });

  it('messages_off while sending or the automatic messages are off, or the switches are unread', async () => {
    const closed = setup(undefined, async () => ({ ...OPEN, open: false }));
    const manual = setup(undefined, async () => ({ ...OPEN, automaticOn: false }));
    const unread = setup(undefined, () => Promise.reject(new Error('no database')));
    for (const templates of [closed, manual, unread])
      expect(await templates.ready()).toEqual(['messages_off']);
  });

  it('names every problem, in one order', async () => {
    vi.stubEnv('STRIPE_ENABLED', '');
    const all = setup([], async () => ({ open: false, automaticOn: false }));
    expect(await all.ready()).toEqual([
      'payments_off',
      'link_template',
      'finished_template',
      'messages_off',
    ]);
  });
});
