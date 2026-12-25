import type { DifferenceKind } from '../../compare/index.ts';

/** The numbers of the file REPORT; a kind that is not named is 0. */
export type Counts = Readonly<Partial<Record<DifferenceKind, number>>>;

interface Broken<Program extends string> {
  /** What is broken, as the log of the check names it. */
  readonly name: string;
  /** The program that must end red. */
  readonly program: Program;
}

/** Broken in the restored database. Both texts run as `postgres`, with the triggers off. */
export interface DatabaseDamage extends Broken<'compare'> {
  readonly damage: string;
  readonly undo: string;
  readonly report: Counts;
}

/** A name that is gone from the list of saved keys. */
export interface NameDamage extends Broken<'needs'> {
  readonly lost: string;
  readonly says: string;
}

/** A copy that was made of some parts of the database only. */
export interface CopyDamage extends Broken<'open'> {
  readonly parts: readonly string[];
  readonly says: string;
}

export type Damage = DatabaseDamage | NameDamage | CopyDamage;

export interface Outcome {
  readonly status: number | null;
  readonly log: string;
}

export interface Compared extends Outcome {
  /** The text of the file REPORT. */
  readonly report: string;
}

/** The programs under test and the way to the restored database; a unit test hands in others. */
export interface Programs {
  readonly sql: (text: string) => Outcome;
  readonly compare: () => Compared;
  readonly needs: (lost: string) => Outcome;
  readonly open: (parts: readonly string[]) => Outcome;
}

export interface Finding {
  readonly faults: readonly string[];
  /** The words of the program, shown when there is a fault: every row of the check is invented. */
  readonly log: string;
}
