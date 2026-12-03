import { accountCalls, type PhotoSteps } from '@ab/client-core';
import type { AccountProfile } from '@ab/shared';
import { call } from '@ab/mobile-kit';
import { signedUpload } from '@/core/lib/http/upload-slot';
import type { PickedAvatar } from '@/account/lib/avatar';

// The /me writes (R-ACC-02..05). Each answers the fresh profile
// (the password, which every login may change, is the kit's: @ab/mobile-kit account).

const account = accountCalls(call);

export const patchProfile = account.updateProfile;

export const changeEmail = account.changeEmail;

export const removeAvatar = account.removeAvatar;

/** R-ACC-05: the API picks the private path; the last step re-checks the bytes. */
export async function uploadPhoto<T>(steps: PhotoSteps<T>, avatar: PickedAvatar): Promise<T> {
  const sign = () => steps.uploadUrl({ mime: avatar.mime, size: avatar.size });
  const path = await signedUpload({ sign, file: { body: avatar.bytes, contentType: avatar.mime } });
  return steps.set({ path });
}

export const uploadAvatar = (avatar: PickedAvatar): Promise<AccountProfile> =>
  uploadPhoto({ uploadUrl: account.avatarUploadUrl, set: account.setAvatar }, avatar);
