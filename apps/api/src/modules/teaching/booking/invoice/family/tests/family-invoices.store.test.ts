import { describe, expect, it } from 'vitest';
import { bookingRequest, IDS, STUDENTS } from '@/modules/teaching/booking/booking.fakes';
import type { BookingStudent } from '@/modules/teaching/booking/core/types';
import { chat, MSG, REQ, upload } from '@/modules/teaching/booking/invoice/booking.invoice.fakes';
import { familySetup } from '@/modules/teaching/booking/invoice/family/family-invoices.fakes';

const CAIRO = '+201001234567';
const ROW = {
  kind: 'package' as const,
  storage_path: `${REQ}/b.png`,
  mime: 'image/png',
  size_bytes: 9,
  source: 'upload' as const,
  message_id: null,
  client_request_id: REQ,
  guardian_id: IDS.g2,
};
const AT = { ruleId: 'R1', actorId: 'actor', studentIds: [IDS.s1, IDS.s3] };
const STORE_AT = { ruleId: 'R1', actorId: 'actor' };
/** A third family the retried draft added: its student is not on the replayed rule. */
const S4 = '88888888-8888-4888-8888-888888888888';
const G3 = 'a3333333-3333-4333-8333-333333333333';
const JEDDAH = { id: G3, phone_e164: '+966501112233', tz: 'Asia/Riyadh' };
const LATE: BookingStudent = {
  id: S4,
  name: 'سارة',
  program: 'quran',
  gender: null,
  teacher_gender_pref: 'female',
  meeting_link_override: null,
  guardian: JEDDAH,
};
const group = (over: Record<string, unknown> = {}) =>
  bookingRequest({ clientRequestId: REQ, studentIds: [IDS.s1, IDS.s3], invoice: upload, ...over });

describe('FamilyInvoices.store — after create_booking returns the rule', () => {
  it("one insert with the rule and the acting admin on every family's row", async () => {
    const { families, repo } = familySetup();
    await families.store([ROW, { ...ROW, guardian_id: IDS.g1 }], STORE_AT);
    expect(repo.insert).toHaveBeenCalledTimes(1);
    expect(repo.insert).toHaveBeenCalledWith([
      { ...ROW, rule_id: 'R1', created_by: 'actor' },
      { ...ROW, guardian_id: IDS.g1, rule_id: 'R1', created_by: 'actor' },
    ]);
  });
});

describe('FamilyInvoices.replayed — a retry after a failed family insert stores it then', () => {
  it('a body with no familyInvoices reads nothing (every usual replay)', async () => {
    const { families, queries, repo } = familySetup();
    await families.replayed(group(), AT);
    expect(queries.students).not.toHaveBeenCalled();
    expect(repo.insert).not.toHaveBeenCalled();
  });

  it('stores the families the first try missed, from their own chat, on the replayed rule', async () => {
    const { families, media, repo } = familySetup();
    media.loadMany.mockResolvedValue(() => ({ id: MSG, phone_e164: CAIRO }));
    await families.replayed(group({ familyInvoices: [{ studentId: IDS.s3, invoice: chat }] }), AT);
    expect(repo.insert).toHaveBeenCalledWith([
      expect.objectContaining({
        guardian_id: IDS.g2,
        message_id: MSG,
        rule_id: 'R1',
        created_by: 'actor',
      }),
    ]);
  });

  it("a retried draft's new family is not on the replayed rule: its receipt is dropped", async () => {
    const { families, media, repo, queries } = familySetup();
    queries.students.mockImplementation(async (ids: readonly string[]) =>
      [...STUDENTS, LATE].filter((s) => ids.includes(s.id)),
    );
    media.loadMany.mockResolvedValue(() => ({ id: MSG, phone_e164: CAIRO }));
    const late = { studentId: S4, invoice: { source: 'upload', path: `${REQ}/c.png` } };
    const retried = group({
      studentIds: [IDS.s1, IDS.s3, S4],
      familyInvoices: [{ studentId: IDS.s3, invoice: chat }, late],
    });
    await families.replayed(retried, AT);
    expect(repo.insert).toHaveBeenCalledWith([expect.objectContaining({ guardian_id: IDS.g2 })]);
  });

  it('a retried draft that dropped a booked family stores nothing and still replays', async () => {
    const { families, repo } = familySetup();
    const retried = group({
      studentIds: [IDS.s1],
      familyInvoices: [{ studentId: IDS.s3, invoice: chat }],
    });
    await expect(families.replayed(retried, AT)).resolves.toBeUndefined();
    expect(repo.insert.mock.calls.flat(2)).toEqual([]);
  });

  it('no entry names a booked student: nothing is read or stored', async () => {
    const { families, queries, repo } = familySetup();
    const retried = group({ familyInvoices: [{ studentId: IDS.s3, invoice: chat }] });
    await families.replayed(retried, { ...AT, studentIds: [IDS.s1, IDS.s2] });
    expect(queries.students).not.toHaveBeenCalled();
    expect(repo.insert).not.toHaveBeenCalled();
  });

  it('a trial stores none', async () => {
    const { families, queries } = familySetup();
    const trial = group({
      package: 'trial',
      invoice: undefined,
      familyInvoices: [{ studentId: IDS.s3, invoice: chat }],
    });
    await families.replayed(trial, AT);
    expect(queries.students).not.toHaveBeenCalled();
  });
});
