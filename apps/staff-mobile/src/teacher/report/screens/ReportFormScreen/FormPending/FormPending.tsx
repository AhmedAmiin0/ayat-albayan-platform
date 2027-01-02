import { BackButton, ErrorState, Screen, ScreenHeader, t } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import type { FormPendingProps } from './FormPending.types';

/** The screen before there is a form to show: loading, or a retry when it failed. */
export function FormPending({ failed, problem, back, retry }: FormPendingProps) {
  return (
    <Screen>
      <ScreenHeader title={t.reports.formTitle} leading={<BackButton onPress={back} />} />
      {failed ? (
        <ErrorState onRetry={retry} message={problem} />
      ) : (
        <Note>{t.common.loading}</Note>
      )}
    </Screen>
  );
}
