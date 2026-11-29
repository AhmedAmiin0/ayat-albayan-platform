import type { StudentStatus } from '@ab/catalog';
import type { StudentProfile } from '@ab/shared';
import { useEffect, type RefObject } from 'react';
import type { FollowedForm } from './use-follow-loaded.types';

/** An untouched form follows a refetched student (useForm resets it from the new defaults). */
export function useFollowLoaded(
  student: StudentProfile,
  form: FollowedForm,
  loadedRef: RefObject<StudentStatus>,
) {
  useEffect(() => {
    if (!form.state.isTouched) loadedRef.current = student.status;
  }, [student, form, loadedRef]);
}
