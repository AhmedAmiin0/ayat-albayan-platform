import { pageBandsOf, pageLineOf, pageLineText, pageRingsOf } from '@ab/client-core';
import type { LessonBookPage } from '@ab/shared';
import { t } from '@ab/web-kit/lib/i18n/i18n';

/** The saved marks as the room draws them, and the report's line for this page alone. */
export const markedPageView = (page: LessonBookPage) => ({
  url: page.url,
  box: { w: page.w, h: page.h },
  rings: pageRingsOf(page),
  bands: pageBandsOf(page),
  line: pageLineText(pageLineOf(page), t.bookReport),
});
