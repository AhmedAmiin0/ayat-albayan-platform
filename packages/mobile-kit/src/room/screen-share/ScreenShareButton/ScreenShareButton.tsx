import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { AppText, Button, ErrorLine } from '../../../ui';
import { space, type, useTheme } from '../../../theme';
import type { ScreenShareButtonProps } from './ScreenShareButton.types';
import { ScreenShareSheet } from './ScreenShareSheet';
import { ShareNotice } from './ShareNotice';
import { useScreenShareButton } from './use-screen-share-button';

/**
 * «مشاركة الشاشة» in its own row over the round controls, like the video's: a leader always, the
 * family side once the teacher allows it; a guest who may not yet asks for it.
 */
export function ScreenShareButton(props: ScreenShareButtonProps) {
  const { color } = useTheme();
  const s = useScreenShareButton(props);
  if (!s.look) return null;
  return (
    <View style={{ paddingHorizontal: space[3], paddingTop: space[2], gap: space[2] }}>
      {s.sharing ? (
        <AppText
          accessibilityLiveRegion="polite"
          style={{ fontSize: type.size.sm, color: color.ink, textAlign: 'center' }}
        >
          {t.classroom.phoneShare.sharing}
        </AppText>
      ) : null}
      {s.notice ? <ShareNotice message={s.notice} onDismiss={s.dismiss} /> : null}
      {s.failed ? <ErrorLine message={t.classroom.phoneShare.failed} /> : null}
      <Button
        label={s.look.label}
        variant={s.look.variant}
        disabled={s.waiting}
        onPress={s.press}
        icon={(ink) => <s.Icon color={ink} />}
      />
      <ScreenShareSheet
        open={s.asking}
        family={s.family}
        onStart={s.start}
        onClose={s.close}
      />
    </View>
  );
}
