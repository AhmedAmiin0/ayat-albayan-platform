import { FormAlert, t } from '@ab/web-kit';

/** What a contacts address shows while the section is off or the key is missing. */
export function ContactsOff() {
  return <FormAlert>{t.common.notFound}</FormAlert>;
}
