import { router } from 'expo-router';
import { backWithin } from '@/core/nav/back-within';
import {
  t,
  useTheme,
  BackButton,
  Chevron,
  ListRow,
  Screen,
  ScreenHeader,
  InsetGroup,
} from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { StripeSwitchRow } from '@/ops/settings/stripe/StripeSwitchRow';
import { useSettingsScreen } from './use-settings-screen';

const back = () => backWithin('/more');

export const SETTINGS_HREF = {
  values: '/more/ops/settings/values',
  communications: '/more/ops/settings/communications',
  google: '/more/ops/settings/google',
  savedReplies: '/more/ops/settings/saved-replies',
} as const;

/** docs/26b §4, R-MSG-01: push deep links land here; credentials stay on the website. */
export function SettingsScreen() {
  const { color } = useTheme();
  const { google, replies, sendLine } = useSettingsScreen();
  const next = <Chevron to="next" color={color.ink3} />;
  return (
    <Screen scroll>
      <ScreenHeader
        title={t.settingsHub.title}
        leading={<BackButton onPress={back} />}
      />
      <InsetGroup>
        <ListRow
          title={t.mobileValues.title}
          trailing={next}
          onPress={() => router.push(SETTINGS_HREF.values)}
        />
        <ListRow
          title={t.settingsPages.communications}
          subtitle={sendLine?.text}
          subtitleLeading={sendLine?.glyph}
          trailing={next}
          onPress={() => router.push(SETTINGS_HREF.communications)}
        />
        {replies ? (
          <ListRow
            title={t.savedReplies.title}
            trailing={next}
            onPress={() => router.push(SETTINGS_HREF.savedReplies)}
          />
        ) : null}
        {google ? (
          <ListRow
            title={t.googleSync.mobile.title}
            trailing={next}
            onPress={() => router.push(SETTINGS_HREF.google)}
          />
        ) : null}
        <StripeSwitchRow />
        <ListRow
          title={t.mobileValues.integrations}
          trailing={<Note>{t.mobileValues.integrationsNote}</Note>}
        />
      </InsetGroup>
      <Note>{t.mobileValues.integrationsHint}</Note>
    </Screen>
  );
}
