import type { DumpEntry, RowsDigest } from '../dump-text/index.ts';
import type { LinkCheck, OutsideCheck } from './answers.schemas.ts';
import type { DifferenceKind, Fault } from './difference.schemas.ts';
import type { Subject } from './names/index.ts';

export interface Difference {
  readonly kind: DifferenceKind;
  readonly subject: Subject;
  /** What is wrong with it, without a name and without a number of rows. */
  readonly fault: string;
}

/** A difference between the two schema texts that is known and right. */
export interface Allowed extends Pick<DumpEntry, 'type' | 'schema' | 'name'> {
  readonly fault: Fault;
  readonly reason: string;
}

/** The seven answers about one restored database. `copy` is the file of the night. */
export interface Inputs {
  readonly rows: Pair<RowsDigest>;
  readonly entries: Pair<readonly DumpEntry[]>;
  readonly links: readonly LinkCheck[];
  readonly outside: readonly OutsideCheck[];
  /** The names of all roles that the restored database has. */
  readonly roles: readonly string[];
}

/** Rights to read of roles that the restored database does not have, and how many such roles. */
export interface LeftOut {
  readonly rights: number;
  readonly roles: number;
}

export interface Pair<T> {
  readonly copy: T;
  readonly target: T;
}

/** How much was compared; of the whole database, never of one table. */
export interface Totals {
  readonly tables: number;
  readonly rows: number;
  readonly counters: number;
  readonly links: number;
  readonly rights: number;
  readonly rules: number;
  readonly outside: number;
}

/** Differences that turn nothing red: only their type and their number are told. */
export interface Counted {
  readonly type: string;
  readonly fault: Fault;
}

export interface Comparison {
  readonly totals: Totals;
  readonly differences: readonly Difference[];
  readonly counted: readonly Counted[];
  /** How many differences allowed.ts let pass. */
  readonly allowed: number;
  readonly leftOut: LeftOut;
}
