import { useId, useState } from 'react';
import { Icon, IconButton, t, cn } from '@ab/web-kit';

export interface SavedRepliesButtonProps {
  /** Outside the 24 h window: shown but locked, with why. */
  locked?: boolean;
  pressed?: boolean;
  onClick?: () => void;
}

interface StateInput {
  pressed: boolean;
  hint: boolean;
  hintId: string;
  toggleHint: () => void;
  onClick: (() => void) | undefined;
}

/** A locked button toggles the hint that says why; an open one does its job. */
const BUTTON_STATE = {
  locked: (s: StateInput) => ({
    'aria-disabled': true,
    'aria-describedby': s.hintId,
    'aria-expanded': s.hint,
    title: t.savedReplies.closedHint,
    onClick: s.toggleHint,
  }),
  open: (s: StateInput) => ({
    'aria-pressed': s.pressed,
    title: t.savedReplies.open,
    onClick: s.onClick,
  }),
};

/** Locked after the window but focusable (aria-disabled) so its reason is read. */
export function SavedRepliesButton({
  locked = false,
  pressed = false,
  onClick,
}: SavedRepliesButtonProps) {
  const hintId = useId();
  const [hint, setHint] = useState(false);
  const toggleHint = () => setHint((v) => !v);
  return (
    <>
      <IconButton
        label={t.savedReplies.open}
        {...BUTTON_STATE[locked ? 'locked' : 'open']({
          pressed,
          hint,
          hintId,
          toggleHint,
          onClick,
        })}
        className={cn(
          'rounded-full',
          pressed && 'bg-lapis-wash text-lapis',
          locked && 'cursor-not-allowed opacity-45 hover:bg-transparent',
        )}
        // The composer keeps its focus (and a «/» trigger its text) when the button is pressed.
        onMouseDown={(e) => e.preventDefault()}
      >
        <Icon name="bolt" className="size-5" />
      </IconButton>
      {locked && (
        <span
          id={hintId}
          role="status"
          hidden={!hint}
          className="min-w-0 self-center text-2xs text-ink-2"
        >
          {t.savedReplies.closedHint}
        </span>
      )}
    </>
  );
}
