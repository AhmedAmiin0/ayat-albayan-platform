import { t } from '@ab/web-kit';

/** Its hour has come: nothing is proposed, the office says which of the two it was. */
export function StartedCell() {
  return <p className="text-ink-2">{t.hr.standIn.web.started.choose}</p>;
}
