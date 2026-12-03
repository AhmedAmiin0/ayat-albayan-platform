import { AVATAR_MAX_BYTES, type AccountProfile } from '@ab/shared';
import { useState } from 'react';
import { t, accountMessage, useAccountAction } from '@ab/mobile-kit';
import { removeAvatar, uploadAvatar } from '@/account/hooks/account-api';
import { type AvatarSource, pickAvatar, type PickedAvatar } from '@/account/lib/avatar';
import type { ActionErrors, AvatarSectionProps } from './AvatarSection.types';

const errorOf = (upload: ActionErrors, remove: ActionErrors): string | undefined =>
  upload.errors.avatar ?? upload.errors.form ?? remove.errors.avatar ?? remove.errors.form;

const avatarOf = (profile: AccountProfile, picked: PickedAvatar | null) => ({
  id: profile.avatar_seed ?? profile.id,
  src: picked?.uri ?? profile.avatar_url,
});

/** R-ACC-05: upload-url, signed upload, then PUT /me/avatar; removing returns to initials. */
export function useAvatarSection({ profile }: AvatarSectionProps) {
  const [picked, setPicked] = useState<PickedAvatar | null>(null);
  const upload = useAccountAction({
    run: uploadAvatar,
    success: t.account.toast.avatar,
    fallback: 'avatar',
    onDone: () => setPicked(null),
  });
  const remove = useAccountAction({
    run: removeAvatar,
    success: t.account.toast.avatarRemoved,
    fallback: 'avatar',
  });

  async function pick(source: AvatarSource) {
    try {
      const photo = await pickAvatar(source);
      if (!photo) return;
      const tooLarge = photo.size > AVATAR_MAX_BYTES;
      upload.reject(tooLarge ? { avatar: accountMessage('avatar_too_large') } : {});
      if (!tooLarge) setPicked(photo);
    } catch {
      upload.reject({ avatar: t.account.errors.permission });
    }
  }

  return {
    picked,
    upload,
    remove,
    busy: upload.pending || remove.pending,
    error: errorOf(upload, remove),
    notice: upload.notice ?? remove.notice,
    avatar: avatarOf(profile, picked),
    onPick: (source: AvatarSource) => void pick(source),
    onUpload: () => picked && upload.submit(picked),
    onCancel: () => setPicked(null),
    onRemove: () => remove.submit(undefined),
  };
}
