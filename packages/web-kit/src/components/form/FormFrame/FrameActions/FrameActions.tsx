import { ButtonRow } from '@ab/web-kit/components/ui/layout/button-row';
import type { FrameActionsProps } from './FrameActions.types';

/** The submit button, in one row with the form's other actions when it has any. */
export function FrameActions({ actions, children }: FrameActionsProps) {
  if (!actions) return children;
  return (
    <ButtonRow>
      {children}
      {actions}
    </ButtonRow>
  );
}
