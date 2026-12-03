import { ConflictException } from '@nestjs/common';
import type { PostgrestError } from '@supabase/supabase-js';
import type { PgErrorMap } from './errors.types';
import { pgError, UNIQUE_VIOLATION } from './pg-error';

const PERSON_ERRORS: PgErrorMap = {
  codes: { [UNIQUE_VIOLATION]: () => new ConflictException({ code: 'duplicate_phone' }) },
};

/** A phone that already exists answers 409 `duplicate_phone`; the rest the default map. */
export function throwIfDbError(error: PostgrestError | null): asserts error is null {
  if (error) throw pgError(error, PERSON_ERRORS);
}
