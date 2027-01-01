import type { VerseWordProps } from './VerseWord.types';
import { useVerseWord } from './use-verse-word';

/**
 * A word of a typed verse. In the room it is a real button (keyboard, focus ring, 44px tall), its
 * marks in data attributes for the end-to-end probe; each marked letter is a span of its own, so
 * only its colour changes and the word keeps its joined shape. In the reader it is plain text.
 */
export function VerseWord(props: VerseWordProps) {
  const w = useVerseWord(props);
  if (!w.tappable) return <span>{props.text} </span>;
  return (
    <>
      <button
        type="button"
        data-testid="typed-word"
        data-at={w.key}
        data-mark={w.kind}
        data-letters={w.letters}
        aria-label={w.label}
        disabled={!w.canTap}
        className={w.className}
        onClick={w.tap}
      >
        {w.runs.map((run) => (
          <span key={run.key} className={run.className}>
            {run.text}
          </span>
        ))}
      </button>{' '}
    </>
  );
}
