import { META_APP_SECRET_NAMES } from '@ab/shared';
import { Ltr, StatusChip, t } from '@ab/web-kit';
import type { MetaAppCardProps } from './MetaAppCard.types';
import { MetaAppActions } from './MetaAppActions';
import { MetaAppCheck } from './MetaAppCheck';
import { MetaAppSecretRow } from './MetaAppSecretRow';

/** One saved Meta app: its ids, its three write-only secrets and, for managers, its actions. */
export function MetaAppCard({ view, manage }: MetaAppCardProps) {
  return (
    <article
      aria-label={view.label}
      className="grid min-w-0 gap-3 rounded-lg border border-rule bg-raised p-4"
    >
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-bold">
          <bdi>{view.label}</bdi>
        </h3>
        <StatusChip
          size="sm"
          tone={view.enabled ? 'ok' : 'neutral'}
          glyph={view.enabled ? 'fill' : 'hollow'}
          label={view.enabled ? t.metaApps.fields.enabled : t.metaApps.fields.disabled}
        />
        <span className="text-xs text-ink-2">
          {t.metaApps.fields.linked.replace('{count}', String(view.linked_numbers))}
        </span>
      </header>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
        <dt className="text-ink-2">{t.metaApps.fields.app_id}</dt>
        <dd className="font-mono">
          <Ltr>{view.app_id}</Ltr>
        </dd>
        <dt className="text-ink-2">{t.metaApps.fields.business_id}</dt>
        <dd className="font-mono">
          <Ltr>{view.business_id ?? '—'}</Ltr>
        </dd>
        <dt className="text-ink-2">{t.metaApps.fields.api_version}</dt>
        <dd className="font-mono">
          <Ltr>{view.api_version}</Ltr>
        </dd>
      </dl>
      <div className="grid">
        {META_APP_SECRET_NAMES.map((name) => (
          <MetaAppSecretRow key={name} view={view} name={name} manage={manage} />
        ))}
      </div>
      {manage && <p className="text-xs text-ink-3">{t.metaApps.secrets.writeOnly}</p>}
      {manage && <MetaAppCheck view={view} />}
      {manage && <MetaAppActions view={view} />}
    </article>
  );
}
