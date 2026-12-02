import type { Db } from '@/common/db/db.module';
import { maybe, pgError } from '@/common/db/errors';

/**
 * What a salesperson owns (migrations 187 and 274, in TypeScript because the API runs as the
 * service role): leads.assigned_to = their profile -> leads.converted_guardian_id -> guardians ->
 * students, plus the students they BROUGHT (students.brought_by = their profile) and those
 * students' guardians.
 */
export interface SalesOwnership {
  leadIds: string[];
  guardianIds: string[];
  studentIds: string[];
  /**
   * E.164: their leads' phones plus every number (main and second) of their leads' and brought
   * students' families.
   */
  phones: string[];
}

export const NO_OWNERSHIP: SalesOwnership = {
  leadIds: [],
  guardianIds: [],
  studentIds: [],
  phones: [],
};

const uniq = (ids: readonly string[]): string[] => [...new Set(ids)];

async function ownedRows(db: Db, profileId: string) {
  const [leads, brought] = await Promise.all([
    db.from('leads').select('id, phone_e164, converted_guardian_id').eq('assigned_to', profileId),
    db.from('students').select('id, guardian_id').eq('brought_by', profileId),
  ]);
  if (leads.error) throw pgError(leads.error);
  if (brought.error) throw pgError(brought.error);
  return { leads: leads.data, brought: brought.data };
}

async function familyRows(db: Db, ids: { guardianIds: string[]; leadGuardians: string[] }) {
  const [guardians, families] = await Promise.all([
    // Every family number, main and second (guardian_phones), as my_sales_phones (migration 974).
    db.from('guardian_phones').select('phone_e164').in('guardian_id', ids.guardianIds),
    // Their lead families' children (as before); a brought student is theirs wherever the family
    // came from.
    ids.leadGuardians.length > 0
      ? db.from('students').select('id').in('guardian_id', ids.leadGuardians)
      : { data: [], error: null },
  ]);
  if (guardians.error) throw pgError(guardians.error);
  if (families.error) throw pgError(families.error);
  return { guardians: guardians.data, children: families.data };
}

// The chain goes in the URL (.in); a salesperson has tens to low hundreds of leads and
// students, fine until thousands.
export async function ownershipOf(db: Db, profileId: string): Promise<SalesOwnership> {
  const { leads, brought } = await ownedRows(db, profileId);
  const leadGuardians = uniq(
    leads.flatMap((l) => (l.converted_guardian_id ? [l.converted_guardian_id] : [])),
  );
  const guardianIds = uniq([...leadGuardians, ...brought.map((s) => s.guardian_id)]);
  const phones = new Set(leads.map((l) => l.phone_e164));
  const leadIds = leads.map((l) => l.id);
  if (guardianIds.length === 0) return { ...NO_OWNERSHIP, leadIds, phones: [...phones] };
  const { guardians, children } = await familyRows(db, { guardianIds, leadGuardians });
  for (const g of guardians) if (g.phone_e164) phones.add(g.phone_e164);
  const studentIds = uniq([...children.map((s) => s.id), ...brought.map((s) => s.id)]);
  return { leadIds, guardianIds, studentIds, phones: [...phones] };
}

/**
 * Who owns a family (docs/21 §6): its children's brought_by plus its converted leads' assigned_to,
 * nulls dropped.
 */
export async function guardianOwnerIds(db: Db, guardianId: string): Promise<string[]> {
  const [brought, leads] = await Promise.all([
    db.from('students').select('brought_by').eq('guardian_id', guardianId),
    db.from('leads').select('assigned_to').eq('converted_guardian_id', guardianId),
  ]);
  if (brought.error) throw pgError(brought.error);
  if (leads.error) throw pgError(leads.error);
  const ids = [...brought.data.map((s) => s.brought_by), ...leads.data.map((l) => l.assigned_to)];
  return uniq(ids.flatMap((id) => (id ? [id] : [])));
}

/**
 * Who owns one student (ownershipOf read backwards; the chat's seat is not ownership): who
 * brought it and who holds the lead its family came from; never a sibling's assistant.
 */
export async function studentOwnerIds(db: Db, studentId: string): Promise<string[]> {
  const data = maybe(
    await db.from('students').select('brought_by, guardian_id').eq('id', studentId).maybeSingle(),
  );
  if (!data) return [];
  const leads = await db
    .from('leads')
    .select('assigned_to')
    .eq('converted_guardian_id', data.guardian_id);
  if (leads.error) throw pgError(leads.error);
  const ids = [data.brought_by, ...leads.data.map((l) => l.assigned_to)];
  return uniq(ids.flatMap((id) => (id ? [id] : [])));
}
