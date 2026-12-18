import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { Button, ErrorLine } from '../../../ui';
import { shape, space, useTheme } from '../../../theme';
import { AskRow } from './AskRow';
import type { ShareAskBannerProps } from './ShareAskBanner.types';
import { useShareAskBanner } from './use-share-ask-banner';

/** The teacher's banner: who asks to share the screen, and whose share she may stop. */
export function ShareAskBanner(props: ShareAskBannerProps) {
  const { color } = useTheme();
  const b = useShareAskBanner(props);
  if (!b.shown) return null;
  return (
    <View
      testID="share-asks"
      accessibilityLabel={t.classroom.phoneShare.requests}
      accessibilityLiveRegion="polite"
      style={{
        marginHorizontal: space[3],
        marginTop: space[2],
        padding: space[3],
        gap: space[2],
        borderRadius: shape.radius.lg,
        backgroundColor: color.page,
        borderWidth: 1,
        borderColor: color.ruleStrong,
      }}
    >
      {b.asks.map((p) => (
        <AskRow key={p.identity} person={p} grants={props.grants} />
      ))}
      {b.sharers.map((p) => (
        <Button
          key={p.identity}
          variant="secondary"
          label={p.label}
          onPress={() => props.grants.revoke(p.identity)}
        />
      ))}
      {b.error ? <ErrorLine message={b.error} /> : null}
    </View>
  );
}
