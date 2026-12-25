import type { Database } from '@ab/db';
import type { z } from 'zod';
import type { FetchLike } from '@/common/infra/http/db-fetch';
import type { KeepStep, Rows, Sums } from './keep.schemas';

type PublicTables = Database['public']['Tables'];
type PublicFunctions = Database['public']['Functions'];
type SecretStatus =
  | 'integration_secrets_status'
  | 'wa_number_secret_status'
  | 'wa_meta_app_secret_status';

export type KeepStepName = z.infer<typeof KeepStep>;
export type SumsByName = z.infer<typeof Sums>;
export type KeepRow = z.infer<typeof Rows>[number];

interface ColumnsOf<Row> {
  /** What tells one row from another; it is printed. */
  key: readonly (keyof Row & string)[];
  /** What is compared; it is never printed. */
  read: readonly (keyof Row & string)[];
}

export type KeptTables = { [T in keyof PublicTables]?: ColumnsOf<PublicTables[T]['Row']> };
export type KeptSecrets = {
  [F in SecretStatus]: ColumnsOf<PublicFunctions[F]['Returns'][number]>;
};

export interface KeptPlace {
  from: 'table' | 'function';
  place: string;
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

export interface RunInput {
  argv: readonly string[];
  env: NodeJS.ProcessEnv;
  stdin: () => Promise<string>;
  /** The real fetch; tests pass a fake. */
  base?: FetchLike;
}

export interface Ending {
  code: number;
  out: string;
  err: string;
}
