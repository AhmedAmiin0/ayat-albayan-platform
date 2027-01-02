export interface RoomNotOpenProps {
  /** When the room opens, in words, on the reader's clock. */
  text: string;
  /** Leaves for the reader's landing, where the lesson waits. */
  onHome: () => void;
}
