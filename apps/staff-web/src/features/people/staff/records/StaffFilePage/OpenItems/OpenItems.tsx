import { QueryState, t } from '@ab/web-kit';
import { OpenLines } from './OpenLines';
import { leaving } from './open-items.helpers';
import type { OpenItemsProps } from './OpenItems.types';
import { useOpenItems } from './use-open-items';

/** What somebody who leaves still has open, each settled in its own place (docs/81 §6). */
export function OpenItems(props: OpenItemsProps) {
  const { ending, linesOf } = useOpenItems(props);
  return (
    <QueryState query={ending} rows={2} errorText={t.hr.file.ending.openError}>
      {(answer) => (
        <OpenLines
          lines={linesOf(answer)}
          quiet={props.quiet === true}
          onFollow={(event) => leaving(event, props.onLeave)}
        />
      )}
    </QueryState>
  );
}
