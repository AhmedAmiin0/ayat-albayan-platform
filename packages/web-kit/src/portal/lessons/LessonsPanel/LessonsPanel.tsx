import { QueryState } from '@ab/web-kit/components/ui/display/query-state';
import type { Props } from './LessonsPanel.types';
import { Lessons } from './Lessons';
import { useLessonsPanel } from './use-lessons-panel';

/** Re-read every 30 seconds and when the family comes back to the page. */
export function LessonsPanel(props: Props) {
  const { query, skipOf } = useLessonsPanel(props);
  return (
    <QueryState query={query}>
      {(read) => (
        <Lessons
          lessons={read}
          student={props.student}
          skip={skipOf(read)}
          exceptNext={props.exceptNext ?? false}
        />
      )}
    </QueryState>
  );
}
