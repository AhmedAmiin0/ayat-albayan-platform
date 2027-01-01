import { Button, t } from '@ab/web-kit';
import type { DoorButtonProps } from './DoorButton.types';

/** The way into a lesson's room, which turns on by itself when the caller's clock opens it. */
export function DoorButton({ label, pending, waits, hint, onPress }: DoorButtonProps) {
  const type = onPress ? 'button' : 'submit';
  return (
    <>
      <Button type={type} size="lg" disabled={waits || pending} onClick={onPress}>
        {pending ? t.classroom.joining : label}
      </Button>
      {hint && (
        <p role="status" className="text-xs text-ink-3">
          {hint}
        </p>
      )}
    </>
  );
}
