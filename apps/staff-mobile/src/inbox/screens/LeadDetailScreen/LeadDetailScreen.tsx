import { formatPhone } from '@ab/core';
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { t, BackButton, ErrorState, ltr, Screen, ScreenHeader } from '@ab/mobile-kit';
import { LeadFacts } from '@/inbox/leads/detail/LeadFacts';
import { LeadReclassify } from '@/inbox/leads/detail/LeadReclassify';
import { LeadAssign } from '@/inbox/leads/detail/LeadAssign';
import { LeadStatusChanger } from '@/inbox/leads/detail/LeadStatusChanger';
import { LeadProfileSection } from '@/inbox/qualification/components/LeadProfileSection';
import { LeadActions } from './LeadActions';
import { useLeadDetailScreen } from './use-lead-detail-screen';

/** R-MOB-02, R-LEAD-03/05. */
export function LeadDetailScreen() {
  const lead = useLeadDetailScreen();
  const backIcon = <BackButton onPress={() => router.back()} />;
  // No header while it loads: the icon alone, its 44pt box at the screen's start edge.
  const back = <View style={{ alignSelf: 'flex-start', marginStart: -10 }}>{backIcon}</View>;
  if (!lead.data) {
    return (
      <Screen>
        {back}
        {lead.isError ? (
          <ErrorState message={t.common.notFound} onRetry={() => void lead.refetch()} />
        ) : null}
      </Screen>
    );
  }
  const title = lead.data.name ?? ltr(formatPhone(lead.data.phone_e164));
  return (
    <Screen>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: 16, paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader title={title} leading={backIcon} />
        <LeadFacts lead={lead.data} />
        <LeadStatusChanger lead={lead.data} />
        <LeadAssign lead={lead.data} />
        <LeadActions lead={lead.data} title={title} />
        <LeadProfileSection lead={lead.data} />
        <LeadReclassify id={lead.data.id} />
      </ScrollView>
    </Screen>
  );
}
