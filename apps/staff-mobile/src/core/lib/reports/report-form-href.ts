/** The stacks that hold a copy of the lesson's form, so back stays in the stack it came from. */
type FormStack = '/teacher/today/report' | '/teacher/reports' | '/teacher/students/report';

export interface FormTarget {
  lessonId: string;
  /** Whose form opens first; without one the form opens on the first report missing. */
  studentId?: string | undefined;
}

/** The lesson's report form in one stack (app/teacher/…/[lessonId]). */
export const reportFormHref =
  (stack: FormStack) =>
  ({ lessonId, studentId }: FormTarget): string =>
    studentId ? `${stack}/${lessonId}?student=${studentId}` : `${stack}/${lessonId}`;
