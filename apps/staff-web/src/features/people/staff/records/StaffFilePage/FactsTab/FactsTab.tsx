import { Link } from '@tanstack/react-router';
import { buttonVariants, Card, cn, t } from '@ab/web-kit';
import { FactList } from '@/features/people/staff/records/FactList';
import type { FactsTabProps } from './FactsTab.types';
import { ResidenceAsk } from './ResidenceAsk';
import { useFactsTab } from './use-facts-tab';

/** What the file says of its person, and the way to their teacher page. */
export function FactsTab(props: FactsTabProps) {
  const { facts, asksResidence, teacherId } = useFactsTab(props);
  return (
    <div className="grid gap-4">
      {asksResidence && <ResidenceAsk onAnswer={props.onEdit} />}
      <Card className="px-5 py-2">
        <FactList facts={facts} />
      </Card>
      {teacherId !== null && (
        <Link
          to="/admin/teachers/$teacherId"
          params={{ teacherId }}
          className={cn(buttonVariants({ variant: 'secondary' }), 'justify-self-start')}
        >
          {t.hr.file.teacherPage}
        </Link>
      )}
    </div>
  );
}
