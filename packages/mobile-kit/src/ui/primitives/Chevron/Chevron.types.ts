export interface ChevronProps {
  /** prev = towards the inline-start, next = towards the inline-end; down in both directions. */
  to: 'prev' | 'next' | 'down';
  color: string;
  size?: number;
}
