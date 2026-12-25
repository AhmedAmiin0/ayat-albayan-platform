import {
  staffContractRoutes,
  staffDepartmentRoutes,
  staffEndingRoutes,
  staffRoutes,
} from '@ab/shared';
import ar from '@ab/shared/i18n/ar.json';
import en from '@ab/shared/i18n/en.json';
import { describe, expect, it } from 'vitest';
import { entityOf } from '@/common/telemetry/activity/activity.route';

type Texts = typeof ar.activity;
type Line = readonly [group: string, verb: string, path: string];

const has = (texts: object, key: string | null): boolean => key !== null && key in texts;
const ownWords = (texts: Texts, group: string): object =>
  Object.entries(texts.actions).find(([name]) => name === group)?.[1] ?? {};

/** The activity page names a line by its action, else by its verb and its entity. */
const isNamed = (texts: Texts, [group, verb, path]: Line): boolean =>
  has(ownWords(texts, group), verb) ||
  (has(texts.verbs, verb) && has(texts.entities, entityOf(path, {}).entity));

const WRITES = [
  ['staff', 'create', staffRoutes.create.path],
  ['staff', 'update', staffRoutes.patch.path],
  ['staff', 'remove', staffRoutes.remove.path],
  ['staffImport', 'importPeople', staffRoutes.import.path],
  ['staffContracts', 'addContract', staffContractRoutes.add.path],
  ['staffContracts', 'editContract', staffContractRoutes.patch.path],
  ['staffEnding', 'endWork', staffEndingRoutes.end.path],
  ['staffEnding', 'undoEnd', staffEndingRoutes.undo.path],
  ['departments', 'create', staffDepartmentRoutes.create.path],
  ['departments', 'update', staffDepartmentRoutes.patch.path],
] as const;

describe('the activity lines of the staff file', () => {
  it.each(WRITES)('%s.%s has words in both languages', (...line) => {
    expect([isNamed(ar.activity, line), isNamed(en.activity, line)]).toEqual([true, true]);
  });
});
