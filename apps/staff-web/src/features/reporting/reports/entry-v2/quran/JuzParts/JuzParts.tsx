import { Button } from '@ab/web-kit';
import { JuzPart } from './JuzPart';
import type { JuzPartsProps } from './JuzParts.types';
import { JuzPicker } from './JuzPicker';
import { useJuzParts } from './use-juz-parts';

/** A track's whole-juz parts, each graded or removed like a surah part, and the juz picker. */
export function JuzParts(props: JuzPartsProps) {
  const { v2, parts, full, fullText, picking, open, close, add, grade, remove } =
    useJuzParts(props);
  return (
    <>
      {parts.map(({ part, index }) => (
        <JuzPart
          key={index}
          name={`${props.name}-juz-${index}`}
          part={part}
          onGrade={(g) => grade(index, g)}
          onRemove={() => remove(index)}
        />
      ))}
      {full ? (
        <p className="text-xs text-ink-3">{fullText}</p>
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="justify-self-start"
          onClick={open}
        >
          {v2.addJuz}
        </Button>
      )}
      {picking && (
        <JuzPicker kind={props.kind} content={props.content} onDone={add} onClose={close} />
      )}
    </>
  );
}
