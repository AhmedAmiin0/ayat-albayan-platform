/** Free text may still go out for this long, else only an approved template. */
export type ReplyWindow =
  | { kind: 'open'; hoursLeft: number; minutesLeft: number }
  | { kind: 'template_only' };
