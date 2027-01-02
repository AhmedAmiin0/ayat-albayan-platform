export interface RoomNotOpenProps {
  /** When the room opens, or that it is over, in words, on the reader's clock. */
  text: string;
  /** Leaves for the reader's landing, where the lesson or the meeting waits. */
  onHome: () => void;
  /** Given, a button asks for the room again; without it the screen asks by itself. */
  onRetry?: () => void;
}
