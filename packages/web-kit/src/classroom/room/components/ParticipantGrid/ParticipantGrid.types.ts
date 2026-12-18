/** This viewer's big view: the tile it enlarged and the tap that enlarges or returns. */
export interface TileEnlarge {
  focused: string | null;
  toggle: (key: string) => void;
}
