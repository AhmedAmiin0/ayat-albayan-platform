/** Hidden from screen readers: each bubble's <time> reads its full date instead. */
export function Day({ label }: { label: string }) {
  return (
    <li className="flex justify-center py-1" aria-hidden="true">
      <span className="rounded-full border border-rule bg-raised px-2.5 py-0.5 text-2xs font-semibold text-ink-3">
        {label}
      </span>
    </li>
  );
}
