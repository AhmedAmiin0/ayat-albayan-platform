import { Link } from '@tanstack/react-router';
import { Button, Dialog, t } from '@ab/web-kit';
import type { TimeOffSavedProps } from './TimeOffSaved.types';

/** The days are closed and every lesson is where it was: the decisions are a page of their own. */
export function TimeOffSaved({ timeOffId, onClose }: TimeOffSavedProps) {
  const W = t.hr.standIn.web;
  return (
    <Dialog
      title={W.saved.title}
      compact
      onClose={onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            {W.later}
          </Button>
          <Button asChild data-autofocus>
            <Link to="/admin/leave-lessons/$timeOffId" params={{ timeOffId }}>
              {W.saved.open}
            </Link>
          </Button>
        </>
      }
    >
      <p className="text-sm">{W.saved.body}</p>
    </Dialog>
  );
}
