import { courseBodyPackage } from '@ab/shared';
import type { CourseDraft } from './draft.flows';

/**
 * A course's body fields. `package` is courseBodyPackage: the schema needs a paid size, the API
 * ignores it and labels the rule with the subscription's own. With subscriptionId (the admin's
 * course of a package) the API waives the invoice and ends it on the package's last lesson.
 */
export const courseParts = (course: Pick<CourseDraft, 'package' | 'subscriptionId'>) => ({
  package: courseBodyPackage(course),
  ...(course.subscriptionId ? { subscriptionId: course.subscriptionId } : {}),
});
