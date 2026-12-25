import { NuqtaGlyph } from '@ab/web-kit';
import type { RuleLinesProps } from './RuleLines.types';

/** What an answer changes, one line for each thing. */
export function RuleLines({ lines }: RuleLinesProps) {
  if (lines.length === 0) return null;
  return (
    <ul className="grid gap-2">
      {lines.map((line) => (
        <li key={line} className="flex items-start gap-2 text-sm text-ink-2">
          <NuqtaGlyph shape="fill" className="mt-1 text-lapis" />
          <span>{line}</span>
        </li>
      ))}
    </ul>
  );
}
