import {
  staffPaperUploadSchema,
  type StaffContract,
  type StaffFile,
  type StaffPaperCreate,
  type StaffPapers,
} from '@ab/shared';
import { toApiIssues, type ApiIssue } from '@ab/core';
import { t } from '@ab/web-kit';
import { HR_ERROR_TEXT } from '@/features/people/staff/api';
import { dayText } from '@/features/people/staff/records/day-text';
import { textOf } from '@/features/people/staff/records/person-fields';
import { kindName } from '@/features/people/staff/records/PapersCard/paper-text';
import {
  olderPapers,
  suggestedOlder,
} from '@/features/people/staff/records/PapersCard/ReplacesField';
import type { PaperValues } from './PaperDialog.types';

const F = t.hr.file.papers.form;
type Kinds = StaffPapers['kinds'];

export const PAPER_MESSAGES = { ...HR_ERROR_TEXT, file_needed: F.fileNeeded };
export const TITLE = { label: F.title, hint: F.titleHint, maxLength: 80 };

const isContractKind = ({ key }: Kinds[number]): boolean => key === 'contract';

/** The paper of a contract is offered only to whoever may see the contracts. */
export const offeredKinds = ({ kinds }: StaffPapers, { contracts }: StaffFile): Kinds =>
  contracts === undefined ? kinds.filter((kind) => !isContractKind(kind)) : kinds;

export const kindOptions = (kinds: Kinds) =>
  kinds.map((kind) => ({ value: kind.id, label: kindName(kind) }));

export const isOfContract = (kinds: Kinds, kindId: string): boolean =>
  kinds.some((kind) => kind.id === kindId && isContractKind(kind));

export const contractOptions = (contracts: readonly StaffContract[]) =>
  contracts.map(({ id, kind, from_day }) => ({
    value: id,
    label: `${t.hr.staff.contractKinds[kind]} · ${dayText(from_day)}`,
  }));

interface Opened {
  list: StaffPapers;
  kinds: Kinds;
  contracts: readonly StaffContract[];
  kindId: string | null;
}
const firstKind = (kinds: Kinds): string =>
  (kinds.find(({ missing }) => missing) ?? kinds[0])?.id ?? '';
const firstContract = (contracts: readonly StaffContract[]): string =>
  (contracts.find(({ state }) => state !== 'ended') ?? contracts[0])?.id ?? '';

export function startOf({ list, kinds, contracts, kindId }: Opened): PaperValues {
  const kind_id = kindId ?? firstKind(kinds);
  return {
    kind_id,
    file: null,
    title: '',
    valid_until: '',
    contract_id: firstContract(contracts),
    replaces: suggestedOlder(olderPapers(list, kind_id)),
  };
}

/** What is wrong with a file, before a byte of it leaves the browser; null: nothing. */
export function fileIssue(file: File): ApiIssue | null {
  const checked = staffPaperUploadSchema.safeParse({ mime: file.type, size: file.size });
  const [first] = toApiIssues(checked.error?.issues ?? []);
  return first ? { ...first, path: 'file' } : null;
}
export function fileProblem(file: File | null): string | undefined {
  const issue = file && fileIssue(file);
  return issue ? new Map(Object.entries(PAPER_MESSAGES)).get(issue.message) : undefined;
}

export function paperIssues(values: PaperValues, ofContract: boolean): ApiIssue[] {
  const file = values.file
    ? fileIssue(values.file)
    : { path: 'file', message: 'file_needed', code: 'custom' };
  const contract =
    ofContract && values.contract_id === ''
      ? { path: '', message: 'paper_contract_needed', code: 'custom' }
      : null;
  return [file, contract].filter((issue) => issue !== null);
}

/**
 * Everything but the stored path, which is known only after the upload: the name of the file
 * stands in for it, so the rest is checked before the file is sent.
 */
export const bodyOf = (v: PaperValues, ofContract: boolean): StaffPaperCreate => ({
  kind_id: v.kind_id,
  path: v.file?.name ?? '',
  title: textOf(v.title),
  valid_until: ofContract ? null : textOf(v.valid_until),
  replaces: textOf(v.replaces),
  contract_id: ofContract ? v.contract_id : null,
});
