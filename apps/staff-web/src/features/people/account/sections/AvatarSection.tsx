import { Avatar, FormAlert, t } from '@ab/web-kit';
import { AccountSection } from './AccountSection';
import { AvatarActions } from './AvatarActions';
import { avatarSeed } from '@/features/people/account/avatar-file';
import type { SectionProps } from './section-props';
import { useAvatarSection } from './use-avatar-section';

const A = t.account.avatar;

/**
 * R-ACC-05: pick a photo (checked here first: JPG/PNG/WebP, 2 MB at most), see it, then upload it;
 * or remove the saved one. Without a photo the initials show. The saved photo's alt names the user.
 */
export function AvatarSection({ profile, onDone }: SectionProps) {
  const { picked, setPicked, upload, remove, pick, error, pending } = useAvatarSection(onDone);
  return (
    <AccountSection title={A.title}>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <Avatar
          name={profile.full_name}
          id={avatarSeed(profile)}
          src={picked?.url ?? profile.avatar_url}
          alt={picked ? A.preview : A.alt.replace('{name}', profile.full_name)}
          size="xl"
          className={picked ? 'outline-2 outline-offset-2 outline-rule-strong outline-dashed' : undefined}
        />
        <div className="grid min-w-0 flex-1 basis-60 gap-3">
          <AvatarActions
            pending={pending}
            previewing={picked !== null}
            hasPhoto={profile.avatar_url !== null}
            onPick={pick}
            onUpload={() => picked && upload.submit(picked.file)}
            onCancel={() => setPicked(null)}
            onRemove={() => remove.submit(undefined)}
          />
          <p className="text-xs text-pretty text-ink-3">{A.hint}</p>
          {error && <FormAlert>{error}</FormAlert>}
        </div>
      </div>
    </AccountSection>
  );
}
