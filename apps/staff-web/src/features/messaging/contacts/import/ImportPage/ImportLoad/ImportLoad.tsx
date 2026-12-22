import { FormAlert, QueryState, t } from '@ab/web-kit';
import type { ImportLoadProps } from './ImportLoad.types';

/** The import's step once read; before that the wait, or the failure: a retry, or not found. */
export function ImportLoad({ read, gone, children }: ImportLoadProps) {
  return (
    <QueryState
      query={read}
      rows={4}
      error={gone ? <FormAlert>{t.common.notFound}</FormAlert> : undefined}
    >
      {() => children}
    </QueryState>
  );
}
