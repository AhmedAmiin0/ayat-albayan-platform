import { Redirect } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { InvalidLinkScreen, Screen, t, useTheme } from '@ab/mobile-kit';
import type { JoinTargetProps } from './JoinTarget.types';
import { useJoinTarget } from './use-join-target';

/** Asks where the link leads, then replaces itself: the room, the meeting tab or the browser. */
export function JoinTarget(props: JoinTargetProps) {
  const { color } = useTheme();
  const { failed, roomHref, goHome } = useJoinTarget(props);
  if (failed) return <InvalidLinkScreen url={props.url} onHome={goHome} />;
  if (roomHref !== null) return <Redirect href={roomHref} />;
  return (
    <Screen>
      <ActivityIndicator accessibilityLabel={t.common.loading} color={color.lapis} />
    </Screen>
  );
}
