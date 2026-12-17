/** One lesson resource a card names. */
export interface ResourceRef {
  lessonId: string;
  resourceId: string;
}

/** The family app's ways to open what a chat card names. */
export interface CardOpeners {
  /** The invited meeting's room. */
  meeting: (meetingId: string) => void;
  /** The resource's signed link. */
  resource: (ref: ResourceRef) => void;
}
