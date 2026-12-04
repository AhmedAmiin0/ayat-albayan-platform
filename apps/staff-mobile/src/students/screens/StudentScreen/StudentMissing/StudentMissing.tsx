import { t, ErrorState, Screen, ScreenHeader } from '@ab/mobile-kit';
import type { StudentMissingProps } from './StudentMissing.types';

/** While the profile loads, or why it could not. */
export function StudentMissing({ failed, notFound, onRetry, leading }: StudentMissingProps) {
  return (
    <Screen>
      <ScreenHeader title={t.students.profile} size="h2" connecting leading={leading} />
      {failed ? (
        <ErrorState onRetry={onRetry} message={notFound ? t.common.notFound : undefined} />
      ) : null}
    </Screen>
  );
}
