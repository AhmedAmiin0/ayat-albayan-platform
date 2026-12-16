import type { AyahEndProps } from './AyahEnd.types';
import { useAyahEnd } from './use-ayah-end';

/** ۝ with the verse number, as the printed mushaf ends each verse; a tap shades the verse. */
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
