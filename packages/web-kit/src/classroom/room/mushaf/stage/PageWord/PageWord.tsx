import type { PageWordProps } from './PageWord.types';
import { usePageWord } from './use-page-word';

/**
 * A word of the shared page: a real button (keyboard, focus ring), its state in data attributes
 * for the end-to-end probe, the pointer's name above it outside the button's own text.
 */
export function PageWord(props: PageWordProps) {
  const w = usePageWord(props);
  return (
    <>
      <span className="relative">
        <button
          type="button"
          data-testid="mushaf-word"
          data-key={props.word}
          data-mark={w.mark}
          data-pointed={w.pointed}
          data-shaded={w.shaded}
          aria-label={w.label}
          disabled={!w.canTap}
          className={w.className}
          onClick={w.tap}
        >
          {props.text}
        </button>
        {w.tag && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-3 start-1/2 rounded-full bg-lapis-fill px-2 font-sans text-2xs leading-normal whitespace-nowrap text-primary-foreground rtl:translate-x-1/2 ltr:-translate-x-1/2"
          >
            {w.tag}
          </span>
        )}
      </span>{' '}
    </>
  );
}
