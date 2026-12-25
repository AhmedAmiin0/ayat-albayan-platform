import { describe, expect, it, vi } from 'vitest';
import type { MarketingStops } from '@/common/rules/marketing';
import { fakeDb } from '@/common/db/testing/fake-db';
import { sampleLead } from './follow-ups.fakes';
import { FollowUpsRepo } from './follow-ups.repo';

// The follow-up plan skips a phone with an open marketing stop, whoever wrote it (a family
// member, staff, Meta), not only a lead that paused itself.
const A = { ...sampleLead(), id: 'lead-a', phone_e164: '+966500071501' };
const B = { ...sampleLead(), id: 'lead-b', phone_e164: '+966500071502' };

describe('FollowUpsRepo.candidates and the stop list', () => {
  it('leaves out a stopped phone, asking all phones in one call', async () => {
    const fake = fakeDb({ leads: [{ data: [A, B] }] });
    const open = vi.fn(async () => [
      { channel: 'whatsapp', external_id: B.phone_e164, source: 'family', created_at: '' },
    ]);
    const repo = new FollowUpsRepo(fake.db, undefined, { open } as unknown as MarketingStops);
    expect((await repo.candidates(3)).map((l) => l.id)).toEqual(['lead-a']);
    expect(open).toHaveBeenCalledWith([A.phone_e164, B.phone_e164]);
  });

  it('an unreadable stop list sends no follow-up this run', async () => {
    const fake = fakeDb({ leads: [{ data: [A] }] });
    const open = vi.fn(async () => {
      throw new Error('down');
    });
    const repo = new FollowUpsRepo(fake.db, undefined, { open } as unknown as MarketingStops);
    await expect(repo.candidates(3)).rejects.toThrow('down');
  });

  it('no lead: the stop list is not asked', async () => {
    const fake = fakeDb({ leads: [{ data: [] }] });
    const open = vi.fn();
    await new FollowUpsRepo(fake.db, undefined, { open } as unknown as MarketingStops).candidates(
      3,
    );
    expect(open).not.toHaveBeenCalled();
  });
});
