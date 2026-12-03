import { ScrollView, View } from 'react-native';
import { t, Screen, ScreenHeader, BackButton, ErrorLine } from '@ab/mobile-kit';
import { InlineConfirm } from '@/core/ui/feedback/InlineConfirm';
import { LinkDone } from './LinkDone';
import { LinkSearch } from './LinkSearch';
import { useLinkFamilyScreen } from './use-link-family-screen';

/**
 * /…/inbox/link-family?phone&leadId, inside the chat's group in the admin and sales trees: find
 * the student by name or code (GET /sales/registration-check), pick one, confirm, and the chat's
 * number becomes the second number of that student's family (leads.link_family). Who follows up
 * the lead does not change; back in the chat it shows the family as on the main number.
 */
export function LinkFamilyScreen() {
  const s = useLinkFamilyScreen();
  return (
    <Screen>
      <ScreenHeader
        title={t.inbox.linkFamily.title}
        subtitle={s.subtitle}
        size="h2"
        connecting
        leading={<BackButton onPress={s.back} />}
      />
      {s.allowed ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ gap: 12, paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
        >
          {s.done ? <LinkDone linked={s.done.linked} onBack={s.back} /> : null}
          {s.picked ? (
            <View style={{ gap: 8 }}>
              <InlineConfirm {...s.confirm} />
              {s.error ? <ErrorLine message={s.error} /> : null}
            </View>
          ) : null}
          {s.searching ? <LinkSearch {...s.search} onSearch={s.find} /> : null}
        </ScrollView>
      ) : null}
    </Screen>
  );
}
