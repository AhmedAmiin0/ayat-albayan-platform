import { SectionHeader, t } from '@ab/web-kit';
import { PaperRow } from '@/features/people/staff/records/PapersCard/PaperRow';
import type { ReplacedPapersProps } from './ReplacedPapers.types';
import { useReplacedPapers } from './use-replaced-papers';

/** What a newer paper replaced and nobody needs to keep: a person may delete it (docs/81 §6). */
export function ReplacedPapers({ personId, papers, onTask }: ReplacedPapersProps) {
  const { headingId } = useReplacedPapers();
  if (papers.length === 0) return null;
  return (
    <section aria-labelledby={headingId}>
      <SectionHeader
        id={headingId}
        level={3}
        title={t.hr.file.papers.replacedPast}
        className="border-t border-rule pt-5 pb-2"
      />
      <ul>
        {papers.map((paper) => (
          <PaperRow key={paper.id} personId={personId} paper={paper} isReplaced onTask={onTask} />
        ))}
      </ul>
    </section>
  );
}
