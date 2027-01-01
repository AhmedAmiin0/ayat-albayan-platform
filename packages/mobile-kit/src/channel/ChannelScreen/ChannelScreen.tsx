import { t } from '../../lib/i18n/i18n';
import { Screen } from '../../ui/layout/Screen';
import { ChannelThread } from '../ChannelThread';
import { ChannelHeader } from '../header/ChannelHeader';
import { ChannelMediaButton } from '../header/ChannelMediaButton';
import { ChannelMediaContext, NO_MEDIA } from '../media-port';
import type { ChannelScreenProps } from './ChannelScreen.types';
import { titleOf } from './channel-screen.helpers';
import { useChannelScreen } from './use-channel-screen';

/**
 * A student channel screen (docs/31 §2), the same in both apps: the head (avatar, title, the
 * people, presence), then the thread. The app reads the student from its route.
 */
export function ChannelScreen({ refs, title, media, banner, trailing, cards }: ChannelScreenProps) {
  const { student, line, avatar } = useChannelScreen({ refs });
  return (
    <Screen chat>
      <ChannelMediaContext value={media ?? NO_MEDIA}>
        <ChannelHeader
          refs={refs}
          title={titleOf(title, student)}
          avatarName={avatar}
          names={line.join(t.studentChannel.namesJoin)}
          trailing={
            <>
              {trailing}
              <ChannelMediaButton refs={refs} />
            </>
          }
        />
      </ChannelMediaContext>
      {banner}
      <ChannelThread refs={refs} media={media} cards={cards} />
    </Screen>
  );
}
