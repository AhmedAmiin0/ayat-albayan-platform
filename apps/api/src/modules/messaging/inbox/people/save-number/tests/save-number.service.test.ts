import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuditService } from '@/common/audit/audit.service';
import type { AuthUser } from '@/common/auth/verify-token';
import { errorCode } from '@/common/http/errors';
import { PHONE, threadRow } from '@/modules/messaging/inbox/inbox.fakes';
import { ThreadsRepo } from '@/modules/messaging/inbox/threads/threads.repo';
import { OwnNumbers } from '@/modules/messaging/numbers';
import { LeadsService, type SavedLead } from '@/modules/sales/leads';
import { lead, LEAD_ID } from '@/modules/sales/leads/leads.fakes';
import { SaveNumberService } from '@/modules/messaging/inbox/people/save-number/save-number.service';

const user = (id: string, role: AuthUser['role']): AuthUser => ({ id, email: null, role });
const ADMIN = user('a1', 'admin');
const SALES = user('s1', 'sales');

/** A chat the academy started: only our own message, so the number is nobody's yet. */
const NOBODY = { lead_id: null, lead_name: null, lead_status: null, lead_source: null };
const stranger = (over: Parameters<typeof threadRow>[0] = {}) =>
  threadRow({ ...NOBODY, display_name: null, last_inbound_at: null, ...over });

const threads = { thread: vi.fn<ThreadsRepo['thread']>(), known: vi.fn<ThreadsRepo['known']>() };
const own = { has: vi.fn<OwnNumbers['has']>() };
const leads = { saveOnce: vi.fn<LeadsService['saveOnce']>() };
const audit = { record: vi.fn<AuditService['record']>() };
let service: SaveNumberService;

const saved = (over: Partial<SavedLead['lead']> = {}, created = true): SavedLead => ({
  lead: lead(over),
  created,
});
const refusal = (by: AuthUser): Promise<string | undefined> =>
  service.save(PHONE, by).then(() => undefined, errorCode);

beforeEach(async () => {
  vi.resetAllMocks();
  threads.thread.mockResolvedValue(stranger());
  own.has.mockResolvedValue(false);
  leads.saveOnce.mockResolvedValue(saved());
  const module = await Test.createTestingModule({
    providers: [
      SaveNumberService,
      { provide: ThreadsRepo, useValue: threads },
      { provide: OwnNumbers, useValue: own },
      { provide: LeadsService, useValue: leads },
      { provide: AuditService, useValue: audit },
    ],
  }).compile();
  service = module.get(SaveNumberService);
});

describe('SaveNumberService: who may save, and which numbers', () => {
  it.each(['teacher', 'assistant', 'guardian', 'student', null] as const)(
    'refuses the base role %s before any read',
    async (role) => {
      expect(await refusal(user('u1', role))).toBe('save_number_forbidden');
      expect(threads.thread).not.toHaveBeenCalled();
      expect(own.has).not.toHaveBeenCalled();
    },
  );

  it('a number with no chat is not found, whoever it is', async () => {
    threads.thread.mockResolvedValue(null);
    own.has.mockResolvedValue(true);
    expect(await refusal(ADMIN)).toBe('thread_not_found');
    expect(threads.known).not.toHaveBeenCalled();
  });

  it.each([
    {
      who: 'a family, by its main or second number',
      row: { guardian_id: 'g1' },
      code: 'family_number',
    },
    { who: 'a teacher', row: { teacher_id: 't1' }, code: 'teacher_number' },
    { who: 'both', row: { guardian_id: 'g1', teacher_id: 't1' }, code: 'family_number' },
  ])('refuses the number of $who: $code', async ({ row, code }) => {
    threads.thread.mockResolvedValue(stranger(row));
    expect(await refusal(SALES)).toBe(code);
    expect(leads.saveOnce).not.toHaveBeenCalled();
  });

  it('refuses our own number, even one with an old lead', async () => {
    threads.thread.mockResolvedValue(stranger({ lead_id: LEAD_ID }));
    own.has.mockResolvedValue(true);
    expect(await refusal(SALES)).toBe('own_number');
    expect(own.has).toHaveBeenCalledWith(PHONE);
    expect(leads.saveOnce).not.toHaveBeenCalled();
  });

  it('refuses a job applicant without naming the list only the admin sees', async () => {
    leads.saveOnce.mockResolvedValue(null);
    expect(await refusal(SALES)).toBe('not_a_customer');
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('answers the lead that is there, also a converted family, and writes nothing', async () => {
    threads.thread.mockResolvedValue(stranger({ lead_id: LEAD_ID, guardian_id: 'g1' }));
    await expect(service.save(PHONE, SALES)).resolves.toEqual({ lead_id: LEAD_ID, created: false });
    expect(leads.saveOnce).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });
});

describe('SaveNumberService: what is written', () => {
  it('sales keep the chat they saved, born with its follow-ups paused by the admin', async () => {
    leads.saveOnce.mockResolvedValue(saved({ assigned_to: SALES.id }));
    await expect(service.save(PHONE, SALES)).resolves.toEqual({ lead_id: LEAD_ID, created: true });
    expect(leads.saveOnce).toHaveBeenCalledExactlyOnceWith({
      phone_e164: PHONE,
      created_by: SALES.id,
      assigned_to: SALES.id,
      last_inbound_at: null,
      follow_up_paused: true,
      follow_up_paused_by: 'admin',
    });
  });

  it('an admin names no owner; the message time of a chat that had one is kept', async () => {
    const at = '2026-10-02T08:00:00Z';
    threads.thread.mockResolvedValue(stranger({ last_inbound_at: at }));
    await service.save(PHONE, ADMIN);
    expect(leads.saveOnce).toHaveBeenCalledExactlyOnceWith({
      phone_e164: PHONE,
      created_by: ADMIN.id,
      assigned_to: null,
      last_inbound_at: at,
      follow_up_paused: true,
      follow_up_paused_by: 'admin',
    });
  });

  it('audits the new lead once, with the owner it ended with', async () => {
    leads.saveOnce.mockResolvedValue(saved({ assigned_to: 's2' }));
    await service.save(PHONE, ADMIN);
    expect(audit.record).toHaveBeenCalledExactlyOnceWith({
      actorId: ADMIN.id,
      entity: 'leads',
      entityId: LEAD_ID,
      action: 'saved_from_chat',
      after: { assigned_to: 's2' },
    });
  });

  it("a press that lost the race answers the other one's lead and leaves no audit row", async () => {
    leads.saveOnce.mockResolvedValue(saved({ assigned_to: 's2' }, false));
    await expect(service.save(PHONE, SALES)).resolves.toEqual({ lead_id: LEAD_ID, created: false });
    expect(audit.record).not.toHaveBeenCalled();
  });
});
