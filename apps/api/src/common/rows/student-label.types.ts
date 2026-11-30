/** A student as a row embeds it: any part may be missing. */
export interface StudentLike {
  id?: string | null;
  code?: string | null;
  name?: string | null;
}

export interface StudentLabel {
  code: string;
  name: string;
}

export interface StudentIdLabel extends StudentLabel {
  id: string;
}
