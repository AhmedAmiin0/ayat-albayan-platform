import { describe, expect, it } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import {
  fakePolicy,
  type FakePolicyInput,
} from '@/modules/messaging/notification-rules/policy/policy.fakes';
import { FollowUpTiming } from './follow-up-timing';
import { FollowUpsSettings } from './follow-ups.settings';

// docs/77-crm-pipeline-plan «The follow-up warning»: one reader for the job and the board. Null
// when automatic messages or the follow_up_slots rule are off, so neither warns nor sends.

const timing = { hours: [6], slots_from_hours: 24, slots_to_days: 3 };

const reader = (auto: boolean, rules?: FakePolicyInput) =>
  new FollowUpTiming(
    readerOf(FollowUpsSettings, { auto_messages_enabled: auto }),
    fakePolicy(rules),
  );

describe('FollowUpTiming', () => {
  it('answers the rule timing while automatic messages and the rule are on', async () => {
    const rules = { mode: 'module' as const, rows: [{ key: 'follow_up_slots', timing }] };
    expect(await reader(true, rules).read()).toEqual(timing);
  });

  it('answers the legacy settings when the rule has no timing of its own', async () => {
    const rules = {
      settings: {
        follow_up_hours: [6, 48],
        follow_up_slots_from_hours: 24,
        follow_up_slots_to_days: 3,
      },
    };
    expect(await reader(true, rules).read()).toEqual({
      hours: [6, 48],
      slots_from_hours: 24,
      slots_to_days: 3,
    });
  });

  it('is null while automatic messages are off', async () => {
    expect(await reader(false).read()).toBeNull();
  });

  it('is null while the follow_up_slots rule is off', async () => {
    const rules = { mode: 'module' as const, rows: [{ key: 'follow_up_slots', enabled: false }] };
    expect(await reader(true, rules).read()).toBeNull();
  });
});
