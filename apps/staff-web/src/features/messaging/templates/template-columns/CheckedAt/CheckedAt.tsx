import type { CheckedAtProps } from './CheckedAt.types';
import { useCheckedAt } from './use-checked-at';

export function CheckedAt({ at }: CheckedAtProps) {
  const text = useCheckedAt(at);
  return (
    <time dateTime={at} className="tabular-nums text-ink-2">
      {text}
    </time>
  );
}
