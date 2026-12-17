export interface WordmarkProps {
  /** «Ayat Al-Bayan». */
  title: string;
  /** Arabic gets no letter spacing, which would break the joins. */
  subtitle: string;
  color: string;
  /** Noto Sans Arabic is registered (the startup cover can come before it). */
  fontsLoaded?: boolean;
}
