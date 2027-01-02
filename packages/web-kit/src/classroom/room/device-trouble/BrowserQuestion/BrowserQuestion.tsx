import { t } from '@ab/web-kit/lib/i18n/i18n';
import { useBrowserQuestion } from './use-browser-question';

/**
 * Drawn while the browser owes an answer about the camera or microphone. Its question can hide
 * behind the keyboard or be overlooked, so after a few seconds one line points at it. The line is
 * empty until then, which a screen reader needs to announce it.
 */
export function BrowserQuestion() {
  const { late } = useBrowserQuestion();
  return (
    <p
      role="status"
      className="rounded-md bg-act-soft px-3 py-2 text-sm font-semibold text-ink empty:sr-only"
    >
      {late && t.classroom.deviceHelp.question}
    </p>
  );
}
