export interface LessonJoinProps {
  lessonId: string;
}

/** What the page shows for the lesson's join window: the room link, or a line saying why not. */
export interface JoinView {
  url: string | null;
  note: string | null;
}
