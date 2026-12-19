import { describe, expect, it } from 'vitest';
import { systemResolver } from '@/common/auth/permissions';
import { IN_CHUNK } from '@/common/db/read-all';
import { PushAudience } from '@/common/push/dispatch/push.audience';
import { fakePushDb } from '@/common/push/push.fakes';
import { fakePolicy } from '@/modules/messaging/notification-rules/policy/policy.fakes';

const many = Array.from({ length: 250 }, (_, i) => ({
  id: `p${i}`,
  role: 'admin',
  push_tokens: [`ExponentPushToken[${i}]`],
}));

describe('PushAudience.recipients: a long list is read in chunks (the URL limit)', () => {
  it('every profile is read and keeps its token; each table is read chunk by chunk', async () => {
    const { db, from } = fakePushDb(many);
    const audience = new PushAudience(db, systemResolver, fakePolicy());
    const out = await audience.recipients('new_student', many.map((p) => p.id));
    expect(out.map((p) => p.id)).toEqual(many.map((p) => p.id));
    expect(out.map((p) => p.push_tokens)).toEqual(many.map((p) => p.push_tokens));
    const reads = (table: string) => from.mock.calls.filter(([t]) => t === table).length;
    const chunks = Math.ceil(many.length / IN_CHUNK);
    expect(chunks).toBeGreaterThan(1);
    expect(reads('profiles')).toBe(chunks);
    expect(reads('push_device_sessions')).toBe(chunks);
  });
});
