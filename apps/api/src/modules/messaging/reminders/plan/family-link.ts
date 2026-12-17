/**
 * The link a family's message carries (docs/71 Part 3): a platform lesson keeps its stored link
 * (fixed_link, the teacher's Meet), since our classroom reaches families only as lesson_join_link;
 * a static lesson has no fixed_link and carries the link sentLinks gave it.
 */
export const familyLink = (lesson: {
  meeting_link: string | null;
  fixed_link?: string | null;
}): string | null => (lesson.fixed_link === undefined ? lesson.meeting_link : lesson.fixed_link);
