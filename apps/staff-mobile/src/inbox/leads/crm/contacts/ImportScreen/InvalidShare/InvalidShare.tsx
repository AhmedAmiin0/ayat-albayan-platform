import { Button, ErrorLine, t } from '@ab/mobile-kit';
import type { InvalidShareProps } from './InvalidShare.types';
import { useInvalidShare } from './use-invalid-share';

/** At the review and in the run's report: the rows held back, to fix and upload again. */
export function InvalidShare(props: InvalidShareProps) {
  const s = useInvalidShare(props);
  if (s.label === null) return null;
  return (
    <>
      <Button label={s.label} onPress={s.share} busy={s.sharing} variant="secondary" />
      {s.failed ? <ErrorLine message={t.crm.contacts.common.errors.failed} /> : null}
    </>
  );
}
