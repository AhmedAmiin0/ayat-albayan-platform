import { Link } from '@tanstack/react-router';
import {
  Button,
  buttonVariants,
  EmptyState,
  FormAlert,
  ListSkeleton,
  Skeleton,
  t,
} from '@ab/web-kit';
import type { ProfileUnavailableProps } from './ProfileUnavailable.types';
import { profileGap } from './profile-gap';

/** The student file before it can show: a skeleton, a way back from a 404, or a retry. */
export function ProfileUnavailable({ error, onRetry }: ProfileUnavailableProps) {
  const gap = profileGap(error);
  return (
    <>
      {gap === 'loading' && (
        <div className="grid gap-4">
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="w-1/2" />
          <ListSkeleton />
        </div>
      )}
      {gap === 'missing' && (
        <EmptyState
          title={t.common.notFound}
          action={
            <Link to="/admin/students" className={buttonVariants({ variant: 'secondary' })}>
              {t.peopleEdit.backToStudents}
            </Link>
          }
        />
      )}
      {gap === 'failed' && (
        <FormAlert>
          {t.common.loadFailed}{' '}
          <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
            {t.common.retry}
          </Button>
        </FormAlert>
      )}
    </>
  );
}
