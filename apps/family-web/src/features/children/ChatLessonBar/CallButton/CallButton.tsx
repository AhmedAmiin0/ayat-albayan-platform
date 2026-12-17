import { Button, Icon, t } from '@ab/web-kit';
import { LessonWayIn } from '@/features/children/ChatLessonBar/LessonWayIn';
import type { Props } from './CallButton.types';
import { useCallButton } from './use-call-button';

/**
 * Calls only inside a scheduled lesson (docs/72 Part 7 item 3): the way in inside its window,
 * otherwise a disabled button saying when the next one is; never a direct ringing call.
 */
export function CallButton({ state, tz }: Props) {
  const { disabled, early } = useCallButton({ state, tz });
  if (state.kind === 'loading') return null;
  if (state.kind === 'enabled')
    return <LessonWayIn lessonId={state.lessonId} label={t.portal.join} />;
  return (
    <div className="grid gap-1">
      <Button type="button" variant="secondary" disabled className="justify-self-start">
        <Icon name="call" />
        {disabled}
      </Button>
      {early && <p className="text-xs text-ink-3">{t.portal.lessonLive.opensNote}</p>}
    </div>
  );
}
