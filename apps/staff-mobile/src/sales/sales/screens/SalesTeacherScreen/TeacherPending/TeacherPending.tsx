import { ErrorState, Screen, ScreenHeader, t } from '@ab/mobile-kit';
import { PendingBody } from './PendingBody';
import type { TeacherPendingProps } from './TeacherPending.types';

/** Before the teacher shows: the load error, else the pending body. */
export function TeacherPending({ back, failed, loaded, onRetry }: TeacherPendingProps) {
  return (
    <Screen>
      <ScreenHeader title={t.sales.teachers.title} leading={back} />
      {failed ? (
        <ErrorState message={t.sales.loadFailed} onRetry={onRetry} />
      ) : (
        <PendingBody loaded={loaded} />
      )}
    </Screen>
  );
}
