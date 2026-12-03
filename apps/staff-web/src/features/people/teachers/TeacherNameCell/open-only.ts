/** The name opens the teacher without the row click also firing. */
export const openOnly =
  (onOpen: (teacherId: string) => void, teacherId: string) =>
  (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    onOpen(teacherId);
  };
