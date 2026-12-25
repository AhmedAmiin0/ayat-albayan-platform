import type { Database } from '@ab/db';
import type { z } from 'zod';
import type { KeepStep, Rows, Sums } from './keep.schemas';

type PublicTables = Database['public']['Tables'];
type TableName = keyof PublicTables;

export type KeepStepName = z.infer<typeof KeepStep>;
export type SumsByName = z.infer<typeof Sums>;
export type KeepRow = z.infer<typeof Rows>[number];

interface ColumnsOf<T extends TableName> {
  /** What tells one row from another; it is printed. */
  key: readonly (keyof PublicTables[T]['Row'] & string)[];
  /** What is compared; it is never printed. */
  read: readonly (keyof PublicTables[T]['Row'] & string)[];
}

export type KeptTables = { [T in TableName]?: ColumnsOf<T> };

export interface KeptTable {
  table: string;
  key: readonly string[];
  read: readonly string[];
}

export interface CompareInput {
  before: SumsByName;
  now: SumsByName;
}

export interface Comparison {
  same: boolean;
  lines: string[];
}
