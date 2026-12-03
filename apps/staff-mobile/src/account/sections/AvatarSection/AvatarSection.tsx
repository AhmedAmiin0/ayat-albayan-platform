import { View } from 'react-native';
import { t, Avatar, AccountCard } from '@ab/mobile-kit';
import { AvatarButtons } from '@/account/sections/AvatarButtons';
import type { AvatarSectionProps } from './AvatarSection.types';
import { useAvatarSection } from './use-avatar-section';

/** R-ACC-05: the photo, or the initials, with its pick, upload and remove buttons. */
export function AvatarSection(props: AvatarSectionProps) {
  const s = useAvatarSection(props);
  return (
    <AccountCard title={t.account.avatar.title} error={s.error} notice={s.notice}>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <Avatar name={props.profile.full_name} id={s.avatar.id} src={s.avatar.src} size="lg" />
      </View>
      <AvatarButtons
        picked={s.picked !== null}
        hasPhoto={props.profile.avatar_url !== null}
        busy={s.busy}
        uploading={s.upload.pending}
        removing={s.remove.pending}
        onPick={s.onPick}
        onUpload={s.onUpload}
        onCancel={s.onCancel}
        onRemove={s.onRemove}
      />
    </AccountCard>
  );
}
