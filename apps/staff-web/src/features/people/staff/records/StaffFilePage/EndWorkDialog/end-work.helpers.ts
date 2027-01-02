import type { ApiIssue } from '@ab/core';
import { STAFF_END_KINDS, staffEndKindSchema, type StaffEnd } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { EndValues } from './EndWorkDialog.types';

const G = t.hr.file.ending;

export const LAST_DAY = { label: G.lastDay, type: 'date', dir: 'ltr', required: true } as const;
export const END_KINDS = STAFF_END_KINDS.map((value) => ({
  value,
  label: t.hr.staff.endKinds[value],
}));
export const END_MESSAGES = { changed: t.hr.file.changed.end.replace('{button}', G.submit) };
export const EMPTY: EndValues = { ended_on: '', end_kind: '' };

const FIELDS = ['ended_on', 'end_kind'] as const;
/** Both at once, so nobody fills in one only to be asked for the other. */
export const endIssues = (values: EndValues): ApiIssue[] =>
  FIELDS.filter((path) => values[path] === '').map((path) => ({
    path,
    message: 'required',
    code: 'invalid_type',
  }));

export const bodyOf = ({ ended_on, end_kind }: EndValues, version: number): StaffEnd => ({
  ended_on,
  end_kind: staffEndKindSchema.parse(end_kind),
  version,
});
