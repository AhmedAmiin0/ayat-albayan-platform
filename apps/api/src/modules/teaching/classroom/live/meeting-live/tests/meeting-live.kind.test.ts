import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR } from '@/common/db/repo-paths.test-util';
import { ar } from '@/common/infra/i18n/server-text';
import { fakeExpo, fakePushDb, fakeWeb, flushPushes, pushService } from '@/common/push/push.fakes';
import { fakePolicy } from '@/modules/messaging/notification-rules/policy/policy.fakes';
import { MeetingLivePush } from '@/modules/teaching/classroom/live/meeting-live/meeting-live.push';
import type { MeetingLiveRepo } from '@/modules/teaching/classroom/live/meeting-live/meeting-live.repo';
import {
  aMeeting,
  CHILD_LOGIN,
  fakeMeetingLive,
  GUARDIAN_LOGIN,
  MEETING,
} from './meeting-live.fakes';

const NOW = new Date('2026-10-05T12:10:00.000Z');

const T = { guardian: 'ExponentPushToken[g]', child: 'ExponentPushToken[c]' };
const PROFILES = [
  { id: GUARDIAN_LOGIN, role: 'guardian', push_tokens: [T.guardian] },
  { id: CHILD_LOGIN, role: 'student', push_tokens: [T.child] },
];
const RULE_OFF = {
  mode: 'module' as const,
  rows: [
    { key: 'meeting_live', enabled: false },
    { key: 'meeting_invite', enabled: true },
  ],
};

/** The real PushService over the logins as they are: roles, permissions and readers decide. */
function real(rules: Parameters<typeof fakePolicy>[0] = {}) {
  const { db, writes } = fakePushDb(PROFILES, { dedup: true });
  const { transport, devices } = fakeExpo();
  const { web, send } = fakeWeb();
  const { repo } = fakeMeetingLive(aMeeting());
  const service = pushService(db, { transport, web, policy: fakePolicy(rules) });
  const push = new MeetingLivePush(repo as unknown as MeetingLiveRepo, service);
  return { push, writes, devices, send };
}

describe('meeting_live through the real push service', () => {
  it('a guardian’s and a child’s phone get it once, whoever enters again', async () => {
    const { push, devices } = real();
    await push.staffEntered(MEETING, NOW);
    await flushPushes();
    expect(devices()).toEqual([T.guardian, T.child]);
    await push.staffEntered(MEETING, NOW);
    await flushPushes();
    expect(devices()).toEqual([T.guardian, T.child]);
  });

  it('its words name no meeting and no child; the browser opens the portal', async () => {
    const { push, writes, send } = real();
    await push.staffEntered(MEETING, NOW);
    await flushPushes();
    const row = writes.find((x) => x.op === 'upsert')?.value;
    expect(row).toMatchObject({ kind: 'meeting_live', ...ar.notifications.meeting_live });
    expect(JSON.stringify(send.mock.calls)).toContain('"url":"/portal"');
  });

  it('its rule off: no row and no push, with the staff’s own rule on', async () => {
    const { push, writes, devices } = real(RULE_OFF);
    await push.staffEntered(MEETING, NOW);
    await flushPushes();
    expect([writes, devices()]).toEqual([[], []]);
  });

  it('rules unreadable: no row, so the next staff arrival tells both logins', async () => {
    const rules = { fail: true };
    const { push, writes, devices } = real(rules);
    await push.staffEntered(MEETING, NOW);
    await flushPushes();
    expect([writes, devices()]).toEqual([[], []]);
    rules.fail = false;
    await push.staffEntered(MEETING, NOW);
    await flushPushes();
    expect(devices()).toEqual([T.guardian, T.child]);
  });
});

describe('migration 20261229000630: the meeting_live push kind', () => {
  const sql = readFileSync(
    join(MIGRATIONS_DIR, '20261229000630_meeting_live_push_kind.sql'),
    'utf8',
  );
  const code = sql.split('\n').filter((l) => !l.trimStart().startsWith('--') && l.trim());

  it('adds the kind alone, re-runnably, under a lock timeout', () => {
    expect(code).toEqual([
      "set local lock_timeout = '5s';",
      "alter type public.push_kind add value if not exists 'meeting_live';",
    ]);
    expect(sql).toContain('MANUAL ROLLBACK');
  });
});
