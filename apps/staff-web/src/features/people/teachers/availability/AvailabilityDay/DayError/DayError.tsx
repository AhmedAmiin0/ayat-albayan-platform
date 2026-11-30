import { NuqtaGlyph } from '@ab/web-kit';
import type { DayErrorProps } from './DayError.types';

export function DayError({ id, text }: DayErrorProps) {
  if (text === undefined) return null;
  return (
    <p id={id} role="alert" className="flex basis-full items-center gap-1.5 text-xs text-danger">
      <NuqtaGlyph shape="struck" />
      <span>{text}</span>
    </p>
  );
}
