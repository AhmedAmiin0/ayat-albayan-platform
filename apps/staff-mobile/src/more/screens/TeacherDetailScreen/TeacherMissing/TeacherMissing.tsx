import { t, ErrorState, Screen, ScreenHeader } from '@ab/mobile-kit';
import type { TeacherMissingProps } from './TeacherMissing.types';

export function TeacherMissing({ back, failed, missing, onRetry }: TeacherMissingProps) {
  return (
    <Screen>
      <ScreenHeader title={t.teachers.profile} leading={back} />
      {failed ? (
        <ErrorState onRetry={onRetry} message={missing ? t.common.notFound : t.common.error} />
      ) : null}
    </Screen>
  );
}
