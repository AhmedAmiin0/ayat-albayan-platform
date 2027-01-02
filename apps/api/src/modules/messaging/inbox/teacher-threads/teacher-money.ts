import type { ThreadView } from '@ab/shared';
import { visibleToTeacher } from '@/common/rules/teacher-money';

/** A chat's last line: a template keeps its name, which says neither, and loses its text. */
export const withoutPayment = (view: ThreadView): ThreadView =>
  visibleToTeacher({ template_key: view.last_template_key, body: view.last_body })
    ? view
    : { ...view, last_body: null };
