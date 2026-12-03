import { FormAlert } from '@ab/web-kit';
import { RegistrationMatches } from '@/features/sales/sales';
import { confirmLine } from './confirm-line';
import type { LinkResultsProps } from './LinkResults.types';

/** The confirm line first: under 640px the dialog is a sheet and ten cards push the end away. */
export function LinkResults({ picked, linkError, searchError, view, onPick }: LinkResultsProps) {
  return (
    <div className="mt-4 grid gap-3" aria-live="polite">
      {picked && <p className="text-sm font-semibold text-ink">{confirmLine(picked)}</p>}
      {linkError && <FormAlert>{linkError}</FormAlert>}
      {searchError && <FormAlert>{searchError}</FormAlert>}
      {view && (
        <RegistrationMatches view={view} by="name" onPick={onPick} picked={picked?.code ?? null} />
      )}
    </div>
  );
}
