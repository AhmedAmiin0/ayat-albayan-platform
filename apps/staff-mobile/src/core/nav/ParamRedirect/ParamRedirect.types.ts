export interface ParamRedirectProps {
  /** Where the old path now lives, without the id. */
  base: string;
  /** The route param carried over as the last segment; none, the base alone. */
  param?: string;
}
