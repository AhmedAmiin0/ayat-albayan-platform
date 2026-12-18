import { cn } from '@ab/web-kit/lib/utils';
import type { GrowingFieldProps } from './GrowingField.types';
import { growingFieldClass } from './growing-field.helpers';
import { useGrowingField } from './use-growing-field';

/**
 * A chat composer's text box: one line that grows with its text and never scrolls inside itself,
 * full width of its row; the composer area around it scrolls once it reaches its own cap.
 */
export function GrowingField({ label, ref, className, onInput, ...props }: GrowingFieldProps) {
  const field = useGrowingField({ ref, value: props.value, onInput });
  return (
    <textarea
      dir="auto"
      {...props}
      ref={field.setRef}
      rows={1}
      aria-label={label}
      onInput={field.onInput}
      className={cn(growingFieldClass, className)}
    />
  );
}
