import { describe, expect, it } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import { fakePolicy } from '@/modules/messaging/notification-rules/policy/policy.fakes';
import { FollowUpTiming } from './follow-up-timing';
import { FollowUpsSettings } from './follow-ups.settings';

const timing = (auto: boolean, rules: Parameters<typeof fakePolicy>[0] = {}) =>
  new FollowUpTiming(
    readerOf(FollowUpsSettings, { auto_messages_enabled: auto }),
    fakePolicy(rules),
  );

const off = {
  mode: 'module' as const,
  rows: [{ key: 'follow_up_slots' as const, enabled: false }],
};

// docs/77-crm-automations-plan rule 13: the same gate FollowUpsJob.runOnce opens before it writes.
describe('FollowUpTiming: whether the follow-ups job writes to leads now', () => {
  it('is on with automatic messages and the follow_up_slots rule on', async () => {
    expect(await timing(true).on()).toBe(true);
  });

  it('is off with automatic messages off, the rule off or the rules unread', async () => {
    expect(await timing(false).on()).toBe(false);
    expect(await timing(true, off).on()).toBe(false);
    expect(await timing(true, { fail: true }).on()).toBe(false);
  });
});
