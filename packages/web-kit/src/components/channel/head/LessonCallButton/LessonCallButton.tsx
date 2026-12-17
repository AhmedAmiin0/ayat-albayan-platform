import { ChatGlyph } from '@ab/web-kit/components/channel/bubble/ChatGlyph';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { LessonCallButtonProps } from './LessonCallButton.types';
import { useLessonCallButton } from './use-lesson-call-button';

/**
 * The chat header's call (docs/72 Part 7 item 3): open inside the lesson window; outside it the
 * button stays visible but disabled, with the next lesson's time beside it, never hidden.
 */
export function LessonCallButton(p: LessonCallButtonProps) {
  const { label, note, noteId, disabled, press } = useLessonCallButton(p);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-rule bg-sunk px-3 py-1.5">
      {note && (
        <p id={noteId} className="text-xs text-ink-2">
          {note}
        </p>
      )}
      <Button
        size="sm"
        variant="secondary"
        className="ms-auto"
        disabled={disabled}
        title={t.lessonLive.call.hint}
        aria-describedby={note ? noteId : undefined}
        onClick={press}
      >
        <ChatGlyph name="video" />
        {label}
      </Button>
    </div>
  );
}
