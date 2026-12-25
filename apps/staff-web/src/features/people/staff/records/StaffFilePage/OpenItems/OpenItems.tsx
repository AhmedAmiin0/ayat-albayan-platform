import { QueryState, t } from '@ab/web-kit';
import { OpenLines } from './OpenLines';
import type { OpenItemsProps } from './OpenItems.types';
import { useOpenItems } from './use-open-items';

const G = t.hr.file.ending;

/** What somebody who leaves still has open, each settled in its own place (docs/81 §6). */
export function OpenItems(props: OpenItemsProps) {
  const { ending, linesOf } = useOpenItems(props);
  return (
    <QueryState query={ending} rows={2} errorText={G.openError}>
      {(answer) => <OpenLines lines={linesOf(answer)} quiet={props.quiet === true} />}
    </QueryState>
  );
}
