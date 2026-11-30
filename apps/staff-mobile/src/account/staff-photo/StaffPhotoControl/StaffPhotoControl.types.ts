import type { RefObject } from 'react';
import type { View } from 'react-native';
import type { StaffPhotoOptions } from '@/account/staff-photo/staff-photo.types';

export interface StaffPhotoControlProps extends StaffPhotoOptions {
  /** The person's name (the initials, the confirm question). */
  name: string;
}

export interface StaffPhotoControlState {
  photo: string | null;
  error: string | undefined;
  notice: string | undefined;
  uploading: boolean;
  removing: boolean;
  busy: boolean;
  confirming: boolean;
  /** The remove button hides while its confirm strip is open. */
  canRemove: boolean;
  confirmRef: RefObject<View | null>;
  backRef: RefObject<View | null>;
  change: () => void;
  askRemove: () => void;
  cancelRemove: () => void;
  confirmRemove: () => void;
}
