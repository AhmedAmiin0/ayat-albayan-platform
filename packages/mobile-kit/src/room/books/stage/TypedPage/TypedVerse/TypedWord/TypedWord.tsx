import { AppText } from '../../../../../../ui';
import type { TypedWordProps } from './TypedWord.types';
import { useTypedWord } from './use-typed-word';

/**
 * A word nested in its half's paragraph; a tap runs the picked tool. Each mark's sign follows the
 * word, so a mark never rests on colour alone; a reader hears the kinds in the word's label.
 */
export function TypedWord(props: TypedWordProps) {
  const w = useTypedWord(props);
  return (
    <>
      <AppText
        testID={`typed-word-${w.key}`}
        accessibilityRole="link"
        accessibilityLabel={w.label}
        accessibilityState={{ disabled: !w.canMark }}
        onPress={w.tap}
        style={w.style}
      >
        {w.runs === null
          ? props.text
          : w.runs.map((run) => (
              <AppText key={run.id} testID={run.id} style={run.style}>
                {run.text}
              </AppText>
            ))}
      </AppText>
      {w.signs.map((sign) => (
        <AppText
          key={sign.k}
          testID={`typed-sign-${w.key}-${sign.k}`}
          importantForAccessibility="no"
          style={sign.style}
        >
          {sign.text}
        </AppText>
      ))}{' '}
    </>
  );
}
