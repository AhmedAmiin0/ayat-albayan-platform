import { Ltr, StatusChip, t } from '@ab/web-kit';
import type { CheckResultProps } from './CheckResult.types';
import { useCheckResult } from './use-check-result';

/** The check's answer: the token (type, expiry in the viewer's zone, scopes), then each number. */
export function CheckResult({ result }: CheckResultProps) {
  const { token, numbers, noNumbers } = useCheckResult(result);
  return (
    <section
      aria-label={t.metaApps.check.title}
      className="grid gap-2 rounded-md border border-rule p-3 text-xs"
    >
      <h4 className="text-sm font-semibold">{t.metaApps.check.title}</h4>
      {token === null && <p className="text-ink-2">{t.metaApps.check.noToken}</p>}
      {token && (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
          <dt className="text-ink-2">{t.metaApps.check.tokenType}</dt>
          <dd className="flex flex-wrap items-center gap-2">
            <Ltr>{token.type}</Ltr>
            <StatusChip size="sm" {...token.chip} />
          </dd>
          <dt className="text-ink-2">{t.metaApps.check.scopes}</dt>
          <dd className="flex flex-wrap gap-1 font-mono">
            {token.scopes.map((scope) => (
              <Ltr key={scope}>{scope}</Ltr>
            ))}
          </dd>
        </dl>
      )}
      {token && <p>{token.expiry}</p>}
      <h5 className="font-semibold">{t.metaApps.check.numbers}</h5>
      {noNumbers && <p className="text-ink-2">{t.metaApps.check.noNumbers}</p>}
      <ul className="grid gap-1">
        {numbers.map((line) => (
          <li key={line.id} aria-label={line.label} className="flex flex-wrap items-center gap-2">
            <bdi>{line.label}</bdi>
            <StatusChip size="sm" {...line.chip} />
          </li>
        ))}
      </ul>
    </section>
  );
}
