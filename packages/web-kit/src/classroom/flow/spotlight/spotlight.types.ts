/** How this viewer sees the room: the family's teacher spotlight and the tile they enlarged. */
export interface RoomView {
  spotlight: boolean;
  /** The key of the tile this viewer tapped big (docs/78 «Big view»), or null. */
  focused: string | null;
}
