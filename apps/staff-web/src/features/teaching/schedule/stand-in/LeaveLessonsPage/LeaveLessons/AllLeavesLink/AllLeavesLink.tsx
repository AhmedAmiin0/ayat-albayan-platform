import { Link } from '@tanstack/react-router';
import { Button, t } from '@ab/web-kit';

export function AllLeavesLink() {
  return (
    <Button asChild variant="secondary">
      <Link to="/admin/leave-lessons">{t.hr.standIn.web.allLeaves}</Link>
    </Button>
  );
}
