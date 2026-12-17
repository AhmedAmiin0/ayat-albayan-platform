import { t } from '@ab/web-kit/lib/i18n/i18n';

/** Only the next lesson, and it is shown above: one quiet line, not an empty box. */
export function NoMore() {
  return <p className="text-sm text-ink-3">{t.portal.app.home.noMore}</p>;
}
