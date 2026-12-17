const all = ['lesson-resources'];

// Every read of one lesson's resources sits under [root, lessonId], so a write or a
// lesson_resource card refreshes the teacher's, the staff's and the family's lists at once.
export const lessonResourceKeys = {
  all,
  ofLesson: (lessonId: string): string[] => [...all, lessonId],
  teacher: (lessonId: string): string[] => [...all, lessonId, 'teacher'],
  staff: (lessonId: string): string[] => [...all, lessonId, 'staff'],
  portal: (input: { studentId: string; lessonId: string }): string[] => [
    ...all,
    input.lessonId,
    'portal',
    input.studentId,
  ],
};
