import { describe, expect, it } from 'vitest';
import { fakePushDb, pushService } from '@/common/push/push.fakes';

// leads.assigned_to and students.brought_by outlive a change of role: whoever they name may teach
// by now, and an owner's alert is about the family, not about her lessons.
const profiles = [
  { id: 'a1', role: 'admin', push_tokens: [] },
  { id: 's1', role: 'sales', push_tokens: [] },
  { id: 'off', role: 'sales', push_tokens: [], disabled_at: '2026-10-05T09:00:00Z' },
  { id: 't1', role: 'teacher', push_tokens: [] },
];
const target = {
  kind: 'lesson_cancelled' as const,
  subject: 'lesson-1',
  vars: { student: 'سهيلة', when: 'الأحد 4 أكتوبر 17:00' },
};

async function told(event: { profileIds: string[]; officeOnly?: boolean }) {
  const { db, writes } = fakePushDb(profiles);
  await pushService(db).notifyProfiles({ ...target, ...event });
  return writes.map((w) => Reflect.get(Object(w.value), 'profile_id'));
}

describe('PushService officeOnly: an alert for the owners of a family', () => {
  it('only the enabled logins that are sales or admin today', async () => {
    const profileIds = profiles.map((p) => p.id);
    expect(await told({ profileIds, officeOnly: true })).toEqual(['a1', 's1']);
  });

  it('nobody is left: no row, and no assistant instead', async () => {
    expect(await told({ profileIds: ['t1', 'off'], officeOnly: true })).toEqual([]);
  });

  it('without it a teacher gets the kind as before', async () => {
    expect(await told({ profileIds: ['t1', 's1'] })).toEqual(['s1', 't1']);
  });
});
