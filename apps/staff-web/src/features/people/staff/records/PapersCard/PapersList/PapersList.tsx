import { Button, Card, EmptyState, Icon, SectionHeader, t } from '@ab/web-kit';
import { MissingRow } from '@/features/people/staff/records/PapersCard/MissingRow';
import { PaperRow } from '@/features/people/staff/records/PapersCard/PaperRow';
import { PaperTasks } from '@/features/people/staff/records/PapersCard/PaperTasks';
import { ReplacedPapers } from '@/features/people/staff/records/PapersCard/ReplacedPapers';
import type { PapersListProps } from './PapersList.types';
import { usePapersList } from './use-papers-list';

/** What waits, what is there, what is missing, then what may go; each with its own way on. */
export function PapersList(props: PapersListProps) {
  const v = usePapersList(props);
  return (
    <Card asChild className="px-5 pt-4 pb-2">
      <section ref={v.card} tabIndex={-1} aria-label={t.hr.file.tabs.papers}>
        <SectionHeader
          title={t.hr.file.tabs.papers}
          className="pb-3"
          action={
            v.canAdd && (
              <Button size="sm" onClick={v.addAny}>
                <Icon name="plus" />
                {t.hr.file.papers.add}
              </Button>
            )
          }
        />
        {v.isEmpty ? (
          <EmptyState title={t.hr.file.papers.empty} className="my-3">
            {v.canAdd && t.hr.file.papers.emptyHint}
          </EmptyState>
        ) : (
          <ul>
            {v.papers.map((paper) => (
              <PaperRow
                key={paper.id}
                personId={props.person.id}
                paper={paper}
                onTask={v.setTask}
              />
            ))}
            {v.missing.map(({ kind, canAdd }) => (
              <MissingRow key={kind.id} kind={kind} canAdd={canAdd} onTask={v.setTask} />
            ))}
          </ul>
        )}
        <ReplacedPapers personId={props.person.id} papers={v.replaced} onTask={v.setTask} />
        {v.hasRows && (
          <p className="border-t border-rule py-3 text-xs text-ink-2">{t.hr.file.papers.logged}</p>
        )}
        <PaperTasks {...props} task={v.task} onClose={v.close} />
      </section>
    </Card>
  );
}
