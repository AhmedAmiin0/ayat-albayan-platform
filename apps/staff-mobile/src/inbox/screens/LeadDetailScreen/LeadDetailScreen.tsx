import { ScrollView, View } from 'react-native';
import { t, BackButton, ErrorState, Screen, ScreenHeader } from '@ab/mobile-kit';
import { LeadFacts } from '@/inbox/leads/detail/LeadFacts';
import { LeadReclassify } from '@/inbox/leads/detail/LeadReclassify';
import { LeadAssign } from '@/inbox/leads/detail/LeadAssign';
import { LeadStatusChanger } from '@/inbox/leads/detail/LeadStatusChanger';
import { LeadProfileSection } from '@/inbox/qualification/components/LeadProfileSection';
import { LeadActions } from './LeadActions';
import { useLeadDetailScreen } from './use-lead-detail-screen';

/** R-MOB-02, R-LEAD-03/05. */
export function LeadDetailScreen() {
  const s = useLeadDetailScreen();
  if (!s.lead) {
    // No header while it loads: the icon alone, its 44pt box at the screen's start edge.
    return (
      <Screen>
        <View style={{ alignSelf: 'flex-start', marginStart: -10 }}>
          <BackButton onPress={s.goBack} />
        </View>
        {s.isError ? <ErrorState message={t.common.notFound} onRetry={s.retry} /> : null}
      </Screen>
    );
  }
  return (
    <Screen>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 16, paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader title={s.title} leading={<BackButton onPress={s.goBack} />} />
        <LeadFacts lead={s.lead} />
        <LeadStatusChanger lead={s.lead} />
        <LeadAssign lead={s.lead} />
        <LeadActions lead={s.lead} title={s.title} />
        <LeadProfileSection lead={s.lead} />
        <LeadReclassify id={s.lead.id} />
      </ScrollView>
    </Screen>
  );
}
