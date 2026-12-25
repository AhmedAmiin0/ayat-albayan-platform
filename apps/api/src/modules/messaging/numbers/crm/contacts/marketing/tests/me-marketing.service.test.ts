import { describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import { answerOf } from '@/common/db/testing/db-answer';
import type { MarketingStops } from '@/common/rules/marketing';
import { MeMarketingService } from '@/modules/messaging/numbers/crm/contacts/marketing/me-marketing.service';
import type { MarketingPeopleRepo } from '@/modules/messaging/numbers/crm/contacts/marketing/marketing-people.repo';

const GUARDIAN = '2d8e3c74-9b90-4e20-bfa0-3c4d5e6f7081';
const guardian: AuthUser = { id: 'u-guardian', email: null, role: 'guardian', permissions: [] };
const student: AuthUser = { id: 'u-student', email: null, role: 'student', permissions: [] };

function world(found: { id: string; phones: string[] } | null) {
  const people = { guardianOf: vi.fn().mockResolvedValue(found) } as unknown as MarketingPeopleRepo;
  const optOuts = {
    state: vi.fn().mockResolvedValue({ allowed: true, since: null, source: null }),
    stop: vi.fn().mockResolvedValue(undefined),
    allow: vi.fn().mockResolvedValue(undefined),
  };
  return {
    service: new MeMarketingService(people, optOuts as unknown as MarketingStops),
    optOuts,
    people,
  };
}

describe('MeMarketingService', () => {
  it("reads the guardian's own phones", async () => {
    const { service, optOuts } = world({ id: GUARDIAN, phones: ['+966500071001'] });
    await service.read(guardian);
    expect(optOuts.state).toHaveBeenCalledWith(['+966500071001']);
  });

  it("a student's own login is refused, nothing read", async () => {
    const { service, people } = world({ id: GUARDIAN, phones: [] });
    await expect(service.read(student)).rejects.toSatisfy((e) => answerOf(e).status === 403);
    expect(people.guardianOf).not.toHaveBeenCalled();
  });

  it('a guardian login without a guardian row is 404', async () => {
    const { service } = world(null);
    await expect(service.read(guardian)).rejects.toSatisfy((e) => answerOf(e).status === 404);
  });

  it('a stop and an allow of the family, audited on the guardian', async () => {
    const { service, optOuts } = world({ id: GUARDIAN, phones: ['+966500071001'] });
    await service.write(guardian, { allowed: false });
    await service.write(guardian, { allowed: true });
    const write = {
      ids: ['+966500071001'],
      source: 'family',
      byId: 'u-guardian',
      target: { entity: 'guardians', entityId: GUARDIAN },
    };
    expect(optOuts.stop).toHaveBeenCalledWith(write);
    expect(optOuts.allow).toHaveBeenCalledWith(write);
  });
});
