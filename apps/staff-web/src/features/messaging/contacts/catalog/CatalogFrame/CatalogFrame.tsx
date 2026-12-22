import { Button, FormAlert, QueryState, t } from '@ab/web-kit';
import { CatalogItem } from '@/features/messaging/contacts/catalog/CatalogItem';
import { SubPageHead } from '@/features/messaging/contacts/SubPageHead';
import type { CatalogFrameProps } from './CatalogFrame.types';

/** The tags or fields page: one list, archived items kept with their mark, one dialog. */
export function CatalogFrame(props: CatalogFrameProps) {
  const LIST = 'grid divide-y divide-rule rounded-md border border-rule';
  return (
    <>
      <SubPageHead
        title={props.title}
        subtitle={props.subtitle}
        action={
          <Button className="ms-auto" onClick={props.onAdd}>
            {props.addLabel}
          </Button>
        }
      />
      <p className="mb-3 text-xs text-ink-3">{props.hint}</p>
      {props.error && <FormAlert className="mb-3">{props.error}</FormAlert>}
      <QueryState query={props.query} rows={6} errorText={t.common.error}>
        {() => (
          <ul aria-label={props.title} className={LIST}>
            {props.rows.length === 0 && <li className="p-4 text-sm text-ink-3">{props.empty}</li>}
            {props.rows.map((row) => (
              <CatalogItem key={row.id} {...row.item} />
            ))}
          </ul>
        )}
      </QueryState>
      {props.dialog}
    </>
  );
}
