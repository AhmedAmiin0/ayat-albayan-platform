import type { AyahEndProps } from './AyahEnd.types';
import { useAyahEnd } from './use-ayah-end';

/** The ayah end ornament with its number, as the printed mushaf ends a verse; a tap shades it. */
export function AyahEnd(props: AyahEndProps) {
  const end = useAyahEnd(props);
  return (
    <>
      <button
        type="button"
        data-testid="mushaf-ayah-end"
        data-ayah={props.ayah}
        data-shaded={end.shaded}
        aria-label={end.label}
        aria-pressed={end.pressed}
        disabled={!end.canShade}
        className={end.className}
        onClick={end.tap}
      >
        {end.glyph}
      </button>{' '}
    </>
  );
}
