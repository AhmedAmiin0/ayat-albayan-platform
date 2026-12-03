import type { RegistrationMatch } from '@ab/shared';
import type { ReactNode } from 'react';
import { Ltr, FormAlert, t } from '@ab/web-kit';
import { RegistrationMatches } from '@/features/sales/sales';
import type { LinkResultsProps } from './LinkResults.types';

/** The name and code are bidi islands so a Latin name never pulls the brackets. */
function slot(part: string, m: RegistrationMatch, key: number): ReactNode {
  if (part === '{name}') return <bdi key={key}>{m.name}</bdi>;
  if (part === '{code}') return <Ltr key={key}>{m.code}</Ltr>;
  return part;
}

const confirmLine = (m: RegistrationMatch): ReactNode[] =>
  t.inbox.linkFamily.confirm.split(/(\{name\}|\{code\})/).map((part, i) => slot(part, m, i));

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
