import { Link } from '@tanstack/react-router';
import { Button, EmptyState, t } from '@ab/web-kit';

/** The list is computed, so this leave may have lessons again (docs/81 §5.2). */
export function AllDecided() {
  const W = t.hr.standIn.web;
  return (
    <EmptyState
      title={W.allDecided}
      action={
        <Button asChild variant="secondary">
          <Link to="/admin/leave-lessons">{W.allLeaves}</Link>
        </Button>
      }
    >
      {W.allDecidedHint}
    </EmptyState>
  );
}
