import { ConflictException, InternalServerErrorException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { world } from '@/modules/sales/sales/assign/tests/sales-assign.fakes';
import { applicant, lead, leadsService } from './leads.fakes';
import type { LeadRow } from './leads.repo';
import type { NewLead } from './leads.types';

const PHONE = '+966501234567';
const OWNER = '00000000-0000-4000-8000-000000000009';
const ROW: NewLead = {
  phone_e164: PHONE,
  created_by: OWNER,
  assigned_to: OWNER,
  last_inbound_at: null,
  follow_up_paused: true,
  follow_up_paused_by: 'admin',
};

/** With the real SalesAssignService behind it; its first salesperson is «a». */
function withAssigner() {
  const deps = leadsService();
  const { service: sales, q, leads: stored } = world();
  Object.assign(deps.service, { sales });
  deps.leads.insert.mockImplementation(async (row: Partial<LeadRow>) => {
    const created = lead(row);
    stored.set(created.id, created);
    return created;
  });
  return { ...deps, q };
}

describe('LeadsService.saveOnce: staff save the number of a chat the academy started', () => {
  it('inserts the row as given, with no other write', async () => {
    const { service, leads } = leadsService();
    leads.insert.mockResolvedValue(lead(ROW));
    await expect(service.saveOnce(ROW)).resolves.toEqual({ lead: lead(ROW), created: true });
    expect(leads.insert).toHaveBeenCalledExactlyOnceWith(ROW);
    expect(leads.update).not.toHaveBeenCalled();
  });

  it('answers null for a job applicant and writes nothing (R-LEAD-04)', async () => {
    const { service, leads, applicants } = leadsService();
    applicants.findByPhone.mockResolvedValue(applicant());
    await expect(service.saveOnce(ROW)).resolves.toBeNull();
    expect(applicants.findByPhone).toHaveBeenCalledWith(PHONE);
    expect(leads.insert).not.toHaveBeenCalled();
  });

  it('loses the race: the row that won is answered as it is, never touched or handed on', async () => {
    const { service, leads, q } = withAssigner();
    const winner = lead({ name: 'أم جود', last_inbound_at: '2026-10-01T09:00:00+00:00' });
    leads.insert.mockRejectedValue(new ConflictException());
    leads.findByPhone.mockResolvedValue(winner);
    await expect(service.saveOnce(ROW)).resolves.toEqual({ lead: winner, created: false });
    expect(leads.findByPhone).toHaveBeenCalledExactlyOnceWith(PHONE);
    expect(leads.update).not.toHaveBeenCalled();
    expect(q.setAssignee).not.toHaveBeenCalled();
  });

  it('throws a conflict with no row behind it, and any other failure without a second read', async () => {
    const { service, leads } = leadsService();
    const conflict = new ConflictException();
    leads.insert.mockRejectedValueOnce(conflict);
    await expect(service.saveOnce(ROW)).rejects.toBe(conflict);
    const down = new InternalServerErrorException();
    leads.insert.mockRejectedValueOnce(down);
    await expect(service.saveOnce(ROW)).rejects.toBe(down);
    expect(leads.findByPhone).toHaveBeenCalledTimes(1);
  });

  it('a lead saved with an owner keeps it; a free one goes to a salesperson', async () => {
    const { service, q } = withAssigner();
    await expect(service.saveOnce(ROW)).resolves.toMatchObject({ lead: { assigned_to: OWNER } });
    expect(q.setAssignee).not.toHaveBeenCalled();
    await expect(service.saveOnce({ ...ROW, assigned_to: null })).resolves.toMatchObject({
      lead: { assigned_to: 'a' },
      created: true,
    });
  });
});
