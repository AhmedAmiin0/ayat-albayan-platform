import type { StudentProfile } from '@ab/shared';
import { useEffect, type RefObject } from 'react';
import { toProfileValues, type ProfileValues } from './profile-form';
import type { FollowedForm } from './use-follow-loaded.types';

/** An untouched form follows a refetched student (useForm resets it from the new defaults). */
export function useFollowLoaded(
  student: StudentProfile,
  form: FollowedForm,
  baseRef: RefObject<ProfileValues>,
) {
  useEffect(() => {
    if (!form.state.isTouched) baseRef.current = toProfileValues(student);
  }, [student, form, baseRef]);
}
