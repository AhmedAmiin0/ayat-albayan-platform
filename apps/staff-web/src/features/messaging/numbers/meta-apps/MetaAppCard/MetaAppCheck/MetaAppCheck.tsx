import { Button, FormAlert, t } from '@ab/web-kit';
import { CheckResult } from './CheckResult';
import type { MetaAppCheckProps } from './MetaAppCheck.types';
import { useMetaAppCheck } from './use-meta-app-check';

/** Check: the token Graph reports for this app and whether each linked number answers. */
export function MetaAppCheck({ view }: MetaAppCheckProps) {
  const { run, pending, label, failed, result } = useMetaAppCheck(view);
  return (
    <div className="grid gap-2">
      <Button
        size="sm"
        variant="secondary"
        className="justify-self-start"
        disabled={pending}
        aria-busy={pending || undefined}
        onClick={run}
      >
        {label}
      </Button>
      {failed && <FormAlert>{t.metaApps.errors.checkFailed}</FormAlert>}
      {result && <CheckResult result={result} />}
    </div>
  );
}
