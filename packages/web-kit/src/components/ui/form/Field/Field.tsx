import { Label, RequiredMark } from '@ab/web-kit/components/ui/form/Label';
import { isolateLtr } from '@ab/web-kit/components/ui/display/Ltr';
import { NuqtaGlyph } from '@ab/web-kit/components/ui/display/nuqta-glyph';
import type { FieldProps } from './Field.types';
import { useField } from './use-field';

/** Label + control + hint + error with aria wiring (docs/07 §6, §10). */
export function Field({ label, id, hint, error, required, children }: FieldProps) {
  const { controlId, hintId, errorId, control } = useField({ id, hint, error, required });
  return (
    <div className="grid content-start gap-1.5">
      <div className="flex items-baseline">
        <Label htmlFor={controlId}>{label}</Label>
        {required && <RequiredMark />}
      </div>
      {children(control)}
      {hint && (
        <p id={hintId} className="text-xs text-ink-3">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="flex items-center gap-1.5 text-xs text-danger">
          <NuqtaGlyph shape="struck" />
          <span>{isolateLtr(error)}</span>
        </p>
      )}
    </div>
  );
}
