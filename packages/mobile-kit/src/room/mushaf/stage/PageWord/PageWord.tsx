import { AppText } from '../../../../ui';
import type { PageWordProps } from './PageWord.types';
import { usePageWord } from './use-page-word';

/**
 * A word of the shared page, nested in its paragraph so the line stays justified; a finger tap
 * runs the picked tool. Its mark's sign and the pointer's name follow it; a screen reader hears
 * them in its label and in the page's notes line.
 */
export function PageWord(props: PageWordProps) {
  const w = usePageWord(props);
  return (
    <>
      <AppText
        testID={`mushaf-word-${props.word}`}
        accessibilityRole="link"
        accessibilityLabel={w.label}
        accessibilityState={{ disabled: !w.canTap }}
        onPress={w.tap}
        style={w.style}
      >
        {props.text}
      </AppText>
      {w.sign ? (
        <AppText
          testID={`mushaf-sign-${props.word}`}
          importantForAccessibility="no"
          style={w.sign.style}
        >
          {w.sign.text}
        </AppText>
      ) : null}
      {w.tag ? (
        <AppText
          testID={`mushaf-tag-${props.word}`}
          importantForAccessibility="no"
          style={w.tag.style}
        >
          {w.tag.text}
        </AppText>
      ) : null}{' '}
    </>
  );
}
