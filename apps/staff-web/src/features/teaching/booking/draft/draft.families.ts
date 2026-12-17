import { FAMILY_INVOICES_MAX, type FamilyInvoice, type InvoiceInput } from '@ab/schedule';
import type { StudentLabel as PickedStudent } from '@ab/shared';
import type { BookingDraft } from './draft';
import { invoiceInput, type InvoiceDraft } from './draft.invoice';
import type { GuestPick, GuestRow, OtherFamily, OtherPick } from './family.types';

// A group lesson may hold students of several families; each family pays for its own children, so
// every family besides the first (the draft's own chat number) attaches its own invoice (R-PAY-03).

type Picks = Pick<BookingDraft, 'students' | 'guests'>;
type Families = Picks & Pick<BookingDraft, 'chatPhone' | 'familyInvoices'>;
interface ReadPicks {
  students: readonly PickedStudent[];
  guests?: readonly GuestPick[] | undefined;
}

const pickedGuests = (d: Families): GuestPick[] =>
  d.students.flatMap((s) =>
    (d.guests ?? []).filter((g) => g.id === s.id && g.guardianPhone !== d.chatPhone),
  );

const familyOf = (d: Families, g: GuestPick): OtherFamily => ({
  phone: g.guardianPhone,
  name: g.guardianName,
  studentId: g.id,
  invoice: d.familyInvoices?.[g.guardianPhone] ?? null,
});

/** The other families in pick order, each named by its first picked student. */
export function otherFamilies(d: Families): OtherFamily[] {
  const guests = pickedGuests(d);
  return guests
    .filter((g, i) => guests.findIndex((x) => x.guardianPhone === g.guardianPhone) === i)
    .map((g) => familyOf(d, g));
}

/** The picked students of other families with their guardian, in pick order. */
export const pickedOthers = (d: ReadPicks): OtherPick[] =>
  d.students.flatMap((student) =>
    (d.guests ?? []).filter((g) => g.id === student.id).map((guest) => ({ student, guest })),
  );

/** The first family pays only for its own children: the other families' are not quoted to it. */
export const firstFamilyCount = (d: ReadPicks): number =>
  Math.max(1, d.students.length - pickedOthers(d).length);

interface Lesson {
  picked: readonly PickedStudent[];
  guests: readonly GuestPick[];
  /** The first family's number: its children are siblings, not another family. */
  familyPhone: string | null;
}

const inLesson = (row: GuestRow, lesson: Lesson): boolean =>
  row.guardian_phone === lesson.familyPhone || lesson.picked.some((s) => s.id === row.id);

/** The booking takes at most FAMILY_INVOICES_MAX other families; their siblings still join. */
function hasRoom(row: GuestRow, lesson: Lesson): boolean {
  const others = pickedOthers({ students: lesson.picked, guests: lesson.guests });
  const phones = new Set(others.map((o) => o.guest.guardianPhone));
  return phones.size < FAMILY_INVOICES_MAX || phones.has(row.guardian_phone);
}

/** Another family's student who is not in the lesson yet, within the cap on other families. */
export const canAddGuest = (row: GuestRow, lesson: Lesson): boolean =>
  !inLesson(row, lesson) && hasRoom(row, lesson);

export const familiesReady = (d: Families): boolean =>
  otherFamilies(d).every((f) => f.invoice !== null);

/** Adds a search row of another family; a student already picked stays as they are. */
export function addGuest(d: Picks, row: GuestRow): Required<Picks> {
  const guests = d.guests ?? [];
  if (d.students.some((s) => s.id === row.id)) return { students: d.students, guests };
  return {
    students: [...d.students, { id: row.id, name: row.name, code: row.code }],
    guests: [
      ...guests.filter((g) => g.id !== row.id),
      { id: row.id, guardianName: row.guardian_name, guardianPhone: row.guardian_phone },
    ],
  };
}

export const dropStudent = (d: Picks, id: string): Required<Picks> => ({
  students: d.students.filter((s) => s.id !== id),
  guests: (d.guests ?? []).filter((g) => g.id !== id),
});

/** One family's invoice set, replaced or removed (null); the other families keep theirs. */
export function familyInvoicePatch(
  d: Pick<BookingDraft, 'familyInvoices'>,
  phone: string,
  invoice: InvoiceDraft | null,
): Required<Pick<BookingDraft, 'familyInvoices'>> {
  const rest = Object.entries(d.familyInvoices ?? {}).filter(([p]) => p !== phone);
  return { familyInvoices: Object.fromEntries(invoice ? [...rest, [phone, invoice]] : rest) };
}

/** Every other family's invoice picked so far; absent for a single family, as before. */
export function familyInvoicesPart(d: Families): { familyInvoices?: FamilyInvoice[] } {
  const sent = otherFamilies(d).flatMap((f) =>
    f.invoice ? [{ studentId: f.studentId, invoice: invoiceInput(f.invoice) }] : [],
  );
  return sent.length > 0 ? { familyInvoices: sent } : {};
}

interface InvoiceParts {
  invoice?: InvoiceInput;
  familyInvoices?: FamilyInvoice[];
}

/** The body's invoices: none for a trial; the first family's, then every other family's. */
export function invoiceParts(d: Families & Pick<BookingDraft, 'invoice' | 'kind'>): InvoiceParts {
  if (d.kind === 'trial') return {};
  return { ...(d.invoice ? { invoice: invoiceInput(d.invoice) } : {}), ...familyInvoicesPart(d) };
}
