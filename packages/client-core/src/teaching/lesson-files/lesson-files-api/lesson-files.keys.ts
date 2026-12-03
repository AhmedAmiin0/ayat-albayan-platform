const all = ['lesson-files'];

// Every lesson-files read sits under one root (one invalidation after a write). Not under
// ['lessons']: a lesson write's refresh of the schedule must not wait for these reads.
export const lessonFileKeys = {
  all,
  ofLesson: (lessonId: string): string[] => [...all, lessonId],
};
