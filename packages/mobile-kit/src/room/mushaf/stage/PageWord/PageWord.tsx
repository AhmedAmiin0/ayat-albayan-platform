import { AppText } from '../../../../ui';
import type { PageWordProps } from './PageWord.types';
import { usePageWord } from './use-page-word';

/**
 * A word of the shared page, nested in its paragraph so the line stays justified; a finger tap
 * runs the picked tool. Its mark, shade and pointer are spoken in its label.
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
      </AppText>{' '}
    </>
  );
}
