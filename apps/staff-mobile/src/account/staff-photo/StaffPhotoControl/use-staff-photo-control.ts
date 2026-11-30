import { useState } from 'react';
import { useConfirmFocus } from '@/account/staff-photo/use-confirm-focus';
import { useStaffPhoto } from '@/account/staff-photo/use-staff-photo';
import type { StaffPhotoOptions } from '@/account/staff-photo/staff-photo.types';
import type { StaffPhotoControlState } from './StaffPhotoControl.types';

export function useStaffPhotoControl(options: StaffPhotoOptions): StaffPhotoControlState {
  const photo = useStaffPhoto(options);
  const [confirming, setConfirming] = useState(false);
  const { confirm, back } = useConfirmFocus(confirming);
  return {
    photo: photo.photo,
    error: photo.error ?? undefined,
    notice: photo.notice ?? undefined,
    uploading: photo.uploading,
    removing: photo.removing,
    busy: photo.uploading || photo.removing,
    confirming,
    canRemove: Boolean(photo.photo) && !confirming,
    confirmRef: confirm,
    backRef: back,
    change: photo.change,
    askRemove: () => setConfirming(true),
    cancelRemove: () => setConfirming(false),
    confirmRemove: () => {
      setConfirming(false);
      photo.remove();
    },
  };
}
