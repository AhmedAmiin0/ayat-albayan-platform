import type { ProfileMessage } from '@/features/people/students/profile/StudentProfileForm/StudentProfileForm.types';

export interface SaveRowProps {
  submitting: boolean;
  message: ProfileMessage | null;
}
