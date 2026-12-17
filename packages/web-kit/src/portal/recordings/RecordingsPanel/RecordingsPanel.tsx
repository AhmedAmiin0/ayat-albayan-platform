import { QueryState } from '@ab/web-kit/components/ui/display/query-state';
import { List } from './List';
import type { Props } from './RecordingsPanel.types';
import { useRecordingsPanel } from './use-recordings-panel';

/** With no lessons yet only the empty note shows, no hint above it. */
export function RecordingsPanel({ student, onOpenReport }: Props) {
  const { query } = useRecordingsPanel({ student });
  return (
    <QueryState query={query}>
      {(data) => <List data={data} student={student} onOpenReport={onOpenReport} />}
    </QueryState>
  );
}
