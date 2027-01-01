/** The texts of ar.json `lessons.shared`: the way out of a course another student shares. */
export interface SharedWords {
  named: string;
  paused: string;
}

export interface SharedTexts {
  words: SharedWords;
  /** An instant in the viewer's clock. */
  when: (at: string) => string;
}
