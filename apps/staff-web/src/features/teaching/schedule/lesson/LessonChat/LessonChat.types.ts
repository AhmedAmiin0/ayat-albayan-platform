export interface LessonChatProps {
  who: 'student' | 'teacher';
  /** The student's or teacher's id. */
  id: string;
  name: string;
}

export interface LessonChatView {
  phone: string | null;
  label: string;
  /** The visible words: a student's chat is the guardian's. */
  text: string;
}
