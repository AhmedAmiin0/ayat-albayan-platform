import type { ViewingNowProps } from './ViewingNow.types';

/** Who else has this chat open, so two people do not answer at once. */
export function ViewingNow({ lines }: ViewingNowProps) {
  return (
    <div role="status" className="grid gap-0.5 text-xs text-lapis empty:hidden">
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  );
}
