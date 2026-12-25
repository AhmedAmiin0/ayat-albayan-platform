import type { Tx } from '../core/rls';
import { asApi } from './hr-records';

// Papers and contracts for the hr-paper*.sql.spec.ts specs (docs/81-hr.md §6), written as the owner
// role, and the API's own writes of a paper.

const DAY = '2027-01-01';

/** The seeded kind with this key. */
export async function kindOf(tx: Tx, key: string): Promise<string> {
  const [kind] = await tx<{ id: string }[]>`select id from public.staff_paper_kinds
    where key = ${key}`;
  if (!kind) throw new Error(`paper kind ${key} is not seeded`);
  return kind.id;
}

export async function openContract(tx: Tx, member: string): Promise<string> {
  const [row] = await tx<{ id: string }[]>`insert into public.staff_contracts
      (member_id, kind, from_day) values (${member}, 'open', ${DAY}) returning id`;
  if (!row) throw new Error('contract not written');
  return row.id;
}

interface NewPaper {
  member: string;
  kind: string;
  path?: string;
  contract?: string;
  until?: string;
  /** Sent by the person and not accepted yet. */
  waiting?: boolean;
}

export async function paper(tx: Tx, input: NewPaper): Promise<string> {
  const path = input.path ?? `e2e/${crypto.randomUUID()}.pdf`;
  const [row] = await tx<{ id: string }[]>`insert into public.staff_papers
      (member_id, kind_id, contract_id, path, mime, size, valid_until, accepted_at)
    values (${input.member}, ${input.kind}, ${input.contract ?? null}, ${path},
      'application/pdf', 1000, ${input.until ?? null}, ${input.waiting ? null : DAY})
    returning id`;
  if (!row) throw new Error('paper not written');
  return row.id;
}

export const replaces = (tx: Tx, input: { old: string; by: string }) =>
  tx`update public.staff_papers set replaced_by = ${input.by} where id = ${input.old}`;

interface AddedPaper {
  member: string;
  kind: string;
  actor: string;
  contract?: string;
  replaces?: string;
}

/** The office's own paper, as the API adds it: accepted at once. */
export async function addPaper(tx: Tx, input: AddedPaper): Promise<string> {
  const path = `${input.member}/${crypto.randomUUID()}.pdf`;
  const [row] = await asApi(
    tx,
    () => tx<{ id: string }[]>`select public.staff_paper_add(${input.member}, ${input.kind},
      ${input.contract ?? null}, ${path}, 'application/pdf', 1000, null, null,
      ${input.replaces ?? null}, ${input.actor}) as id`,
  );
  if (!row) throw new Error('paper not added');
  return row.id;
}

interface AcceptedPaper {
  member: string;
  id: string;
  actor: string;
  replaces?: string;
  /** null = no last day; absent keeps the day the person wrote. */
  day?: string | null;
}

/** Whether the paper still waited and is accepted now. */
export async function acceptPaper(tx: Tx, input: AcceptedPaper): Promise<boolean> {
  const [row] = await asApi(
    tx,
    () => tx<{ ok: boolean }[]>`select public.staff_paper_accept(${input.member}, ${input.id},
      ${input.replaces ?? null}, ${input.actor}, ${input.day !== undefined},
      ${input.day ?? null}) as ok`,
  );
  return row?.ok ?? false;
}

interface PaperRef {
  member: string;
  id: string;
}

/** Whether the paper may be deleted now; `waiting`: the page showed it as not accepted yet. */
export async function claimPaper(
  tx: Tx,
  { member, id, waiting }: PaperRef & { waiting: boolean },
): Promise<boolean> {
  const [row] = await asApi(
    tx,
    () => tx<{ ok: boolean }[]>`select
      public.staff_paper_claim(${member}, ${id}, ${waiting}) as ok`,
  );
  return row?.ok ?? false;
}

export const hidePaper = (tx: Tx, { member, id }: PaperRef) =>
  asApi(tx, () => tx`select public.staff_paper_hide(${member}, ${id})`);

interface StoredPaper {
  accepted: boolean;
  until: string | null;
  replaced_by: string | null;
}

export async function stored(tx: Tx, id: string): Promise<StoredPaper | undefined> {
  const [row] = await tx<StoredPaper[]>`select accepted_at is not null as accepted,
      valid_until::text as until, replaced_by
    from public.staff_papers where id = ${id}`;
  return row;
}
