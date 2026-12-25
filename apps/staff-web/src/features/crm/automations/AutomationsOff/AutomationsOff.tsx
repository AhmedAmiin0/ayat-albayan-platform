import { FormAlert, t } from '@ab/web-kit';

/** What an automations address shows while the section is off: as if it did not exist. */
export function AutomationsOff() {
  return <FormAlert>{t.common.notFound}</FormAlert>;
}
