/** One picked message as the copy shows it: who sent it, when (UTC instant) and its text. */
export interface CopyLine {
  sender: string;
  at: string;
  /** The text, or the words for a file or a voice note. */
  text: string;
  /** An internal note: never copied out of the chat. */
  internal?: boolean;
}
