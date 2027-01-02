/** ar.json `lessons.everybody`, with the app's list separator. */
export interface EverybodyWords {
  /** «{names}»: every student of the lesson. */
  cancel: string;
  move: string;
  /** How one student is taken off: with the lesson's own button, or by asking the office. */
  button: string;
  office: string;
  separator: string;
}

export interface EverybodyAsk {
  students: readonly { name: string }[];
  kind: 'cancel' | 'move';
  /** null: nobody is taken off this lesson alone (it was held, or is a makeup). */
  way: 'button' | 'office' | null;
}
