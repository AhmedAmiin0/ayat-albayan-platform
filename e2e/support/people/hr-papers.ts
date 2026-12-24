import type { Tx } from '../core/rls';

// Papers and contracts for hr-papers.sql.spec.ts (docs/81-hr.md §6), written as the owner role.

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
