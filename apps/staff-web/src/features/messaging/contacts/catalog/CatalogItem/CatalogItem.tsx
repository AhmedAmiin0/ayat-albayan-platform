import { RowMenu, t } from '@ab/web-kit';
import type { CatalogItemProps } from './CatalogItem.types';

/** One tag or field: its name (a tag on its tone), its details and one menu for its actions. */
export function CatalogItem(props: CatalogItemProps) {
  const NAME =
    'inline-flex min-h-7 max-w-full items-center wrap-anywhere rounded-full px-3 py-1 text-sm font-medium text-ink';
  return (
    <li className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
      <span style={props.tone} className={NAME}>
        {props.name}
      </span>
      {props.details.map((detail) => (
        <span key={detail} className="text-xs text-ink-2 tabular-nums">
          {detail}
        </span>
      ))}
      {props.archived && (
        <span className="text-xs text-ink-3">{t.crm.contacts.common.archived}</span>
      )}
      <span className="ms-auto">
        <RowMenu label={props.menuLabel} items={props.menu} />
      </span>
    </li>
  );
}
