import { AppText } from '../../../../ui';
import type { AyahEndProps } from './AyahEnd.types';
import { useAyahEnd } from './use-ayah-end';

/** The ayah end ornament with its number, as the printed mushaf ends a verse. */
export function AyahEnd(props: AyahEndProps) {
  const end = useAyahEnd(props);
  return (
    <>
      <AppText
        testID={`mushaf-ayah-end-${end.key}`}
        accessibilityRole={end.canShade ? 'link' : 'text'}
        accessibilityLabel={end.label}
        accessibilityState={end.canShade ? { checked: end.shaded } : undefined}
        onPress={end.tap}
        style={end.style}
      >
        {end.glyph}
      </AppText>{' '}
    </>
  );
}
