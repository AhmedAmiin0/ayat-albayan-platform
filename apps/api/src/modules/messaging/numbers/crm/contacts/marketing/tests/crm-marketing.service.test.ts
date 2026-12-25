import { describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import { answerOf } from '@/common/db/testing/db-answer';
import type { CrmContactsAccess } from '@/modules/messaging/numbers/crm/contacts/access';
import { CrmMarketingService } from '@/modules/messaging/numbers/crm/contacts/marketing/crm-marketing.service';
import type { MarketingPeopleRepo } from '@/modules/messaging/numbers/crm/contacts/marketing/marketing-people.repo';

const CONTACT = '1c7d2b63-8a8f-4d1f-ae9f-2b3c4d5e6f70';
const PHONES = ['+966500071001', '+966500071002'];
const sales: AuthUser = { id: 'u-sales', email: null, role: 'sales', permissions: [] };
const teacher: AuthUser = { id: 'u-teacher', email: null, role: 'teacher', permissions: [] };

function world(openSource: string | null) {
  const access = {
    viewer: vi.fn((u: AuthUser) => {
      if (u.role === 'teacher') throw new Error('contacts_forbidden');
      return { id: u.id, role: u.role, keys: [] };
    }),
    assertSees: vi.fn().mockResolvedValue({}),
  } as unknown as CrmContactsAccess;
  const people = {
    contactPhones: vi.fn().mockResolvedValue(PHONES),
  } as unknown as MarketingPeopleRepo;
  const open =
    openSource === null ? [] : [{ source: openSource, created_at: '2026-12-01T00:00:00Z' }];
  const optOuts = {
    open: vi.fn().mockResolvedValue(open),
    state: vi.fn().mockResolvedValue({ allowed: true, since: null, source: null }),
    stop: vi.fn().mockResolvedValue(undefined),
    allow: vi.fn().mockResolvedValue(undefined),
  };
  const service = new CrmMarketingService(access, people, optOuts);
  return { service, optOuts, access };
}

describe('CrmMarketingService', () => {
  it('reads the state over all phones of a contact the caller can see', async () => {
    const { service, optOuts, access } = world(null);
    await service.read(sales, CONTACT);
    expect(access.assertSees).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'u-sales' }),
      CONTACT,
    );
    expect(optOuts.state).toHaveBeenCalledWith(PHONES);
  });

  it('a teacher is refused before anything is read', async () => {
    const { service, optOuts } = world(null);
    await expect(service.read(teacher, CONTACT)).rejects.toThrow('contacts_forbidden');
    expect(optOuts.state).not.toHaveBeenCalled();
  });

  it('staff may stop any time, source staff, audited on the contact', async () => {
    const { service, optOuts } = world('word');
    await service.write({ user: sales, id: CONTACT, body: { allowed: false } });
    expect(optOuts.stop).toHaveBeenCalledWith({
      ids: PHONES,
      source: 'staff',
      byId: 'u-sales',
      target: { entity: 'contacts', entityId: CONTACT },
    });
  });

  it.each(['button', 'word', 'family', 'meta', 'import'])(
    'allowing again a person who stopped by themselves (%s) without a note is 422',
    async (source) => {
      const { service, optOuts } = world(source);
      const write = service.write({ user: sales, id: CONTACT, body: { allowed: true } });
      await expect(write).rejects.toSatisfy((e) => answerOf(e).status === 422);
      expect(optOuts.allow).not.toHaveBeenCalled();
    },
  );

  it('with a note it is allowed, the note goes to the audit', async () => {
    const { service, optOuts } = world('button');
    await service.write({
      user: sales,
      id: CONTACT,
      body: { allowed: true, note: 'asked by phone' },
    });
    expect(optOuts.allow).toHaveBeenCalledWith(
      expect.objectContaining({
        ids: PHONES,
        source: 'staff',
        note: 'asked by phone',
      }),
    );
  });

  it('a staff stop is ended without a note', async () => {
    const { service, optOuts } = world('staff');
    await service.write({ user: sales, id: CONTACT, body: { allowed: true } });
    expect(optOuts.allow).toHaveBeenCalled();
  });

  it('a contact the caller cannot see: 404, nothing read or written', async () => {
    const { service, optOuts, access } = world('word');
    vi.mocked(access.assertSees).mockRejectedValue(new Error('contact_not_found'));
    await expect(
      service.write({ user: sales, id: CONTACT, body: { allowed: false } }),
    ).rejects.toThrow('contact_not_found');
    await expect(service.read(sales, CONTACT)).rejects.toThrow('contact_not_found');
    expect(optOuts.stop).not.toHaveBeenCalled();
    expect(optOuts.allow).not.toHaveBeenCalled();
    expect(optOuts.state).not.toHaveBeenCalled();
  });
});
