import { FormAlert, t } from '@ab/web-kit';

/** What an address of the staff module shows while its part is off or the right is missing. */
export function HrOff() {
  return <FormAlert>{t.common.notFound}</FormAlert>;
}
