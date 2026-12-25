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
import type { PaperValues, ShownPaperValues } from './PaperDialog.types';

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

const isOfContract = (kinds: Kinds, kindId: string): boolean =>
  kinds.some((kind) => kind.id === kindId && isContractKind(kind));

export const contractOptions = (contracts: readonly StaffContract[]) =>
  contracts.map(({ id, kind, from_day }) => ({
    value: id,
    label: `${t.hr.staff.contractKinds[kind]} · ${dayText(from_day)}`,
  }));

interface Choices {
  list: StaffPapers;
  kinds: Kinds;
  contracts: readonly StaffContract[];
}
const firstKind = (kinds: Kinds): string =>
  (kinds.find(({ missing }) => missing) ?? kinds[0])?.id ?? '';
const firstContract = (contracts: readonly StaffContract[]): string =>
  (contracts.find(({ state }) => state !== 'ended') ?? contracts[0])?.id ?? '';

const chosenOr = (choices: readonly { id: string }[], chosen: string | null, other: string) =>
  choices.find(({ id }) => id === chosen)?.id ?? other;

export const startOf = ({ kinds, contracts }: Choices, kindId: string | null): PaperValues => ({
  kind_id: chosenOr(kinds, kindId, firstKind(kinds)),
  file: null,
  title: '',
  valid_until: '',
  contract_id: firstContract(contracts),
  replaces: null,
});

const NO_PAPER = { id: '' };

/**
 * What the fields show is what is sent: the lists may be read again while the form is open, and a
 * select whose choice is gone shows another one. Until somebody chooses the older paper it follows
 * from the rest; for a contract it is never the paper of another contract.
 */
export function shownValues(
  { list, kinds, contracts }: Choices,
  values: PaperValues,
): ShownPaperValues {
  const kind_id = chosenOr(kinds, values.kind_id, firstKind(kinds));
  const contract_id = chosenOr(contracts, values.contract_id, firstContract(contracts));
  const older = olderPapers(list, kind_id);
  const ofContract = isOfContract(kinds, kind_id);
  const alike = older.filter((paper) => !ofContract || paper.contract_id === contract_id);
  const replaces = chosenOr([NO_PAPER, ...older], values.replaces, suggestedOlder(alike));
  return { ...values, kind_id, contract_id, replaces, ofContract };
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

/** What no field has a line for, so that a refused save is never silent. */
const FORM_ISSUES = [
  { isBroken: (v: ShownPaperValues) => v.kind_id === '', message: 'paper_kind_off' },
  {
    isBroken: (v: ShownPaperValues) => v.ofContract && v.contract_id === '',
    message: 'paper_contract_needed',
  },
];

export function paperIssues(values: ShownPaperValues): ApiIssue[] {
  const file = values.file
    ? fileIssue(values.file)
    : { path: 'file', message: 'file_needed', code: 'custom' };
  const form = FORM_ISSUES.filter(({ isBroken }) => isBroken(values)).map(({ message }) => ({
    path: '',
    message,
    code: 'custom',
  }));
  return file === null ? form : [file, ...form];
}

/**
 * Everything but the stored path, which is known only after the upload: the name of the file
 * stands in for it, so the rest is checked before the file is sent.
 */
export const bodyOf = (v: ShownPaperValues): StaffPaperCreate => ({
  kind_id: v.kind_id,
  path: v.file?.name ?? '',
  title: textOf(v.title),
  valid_until: v.ofContract ? null : textOf(v.valid_until),
  replaces: textOf(v.replaces),
  contract_id: v.ofContract ? v.contract_id : null,
});
