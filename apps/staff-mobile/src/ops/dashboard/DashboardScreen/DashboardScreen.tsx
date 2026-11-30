import { backWithin } from '@/core/nav/back-within';
import { ScrollView, View } from 'react-native';
import { t, BackButton, ErrorState, Screen, ScreenHeader, Section } from '@ab/mobile-kit';
import { KpiTile } from '@/ops/dashboard/KpiTile';
import { WorkPanel } from '@/ops/dashboard/WorkPanel';
import { useDashboardScreen } from './use-dashboard-screen';

const back = () => backWithin('/more');

/** R-RPT-01, R-RPT-02: the current Riyadh week; no charts; offline keeps saved numbers. */
export function DashboardScreen() {
  const { subtitle, kpis, work, tab, setTab, summaryFailed, workFailed, refresh } =
    useDashboardScreen();
  return (
    <Screen>
      <ScreenHeader
        title={t.mobileAdmin.dashboard.title}
        subtitle={subtitle}
        leading={<BackButton onPress={back} />}
      />
      {summaryFailed ? <ErrorState onRetry={refresh} /> : null}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 20, paddingBottom: 32 }}>
        {kpis ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {kpis.map((k) => (
              <KpiTile
                key={k.key}
                kpi={k}
                selected={k.tab === tab}
                onPress={k.tab ? () => setTab(k.tab ?? 'reports') : undefined}
              />
            ))}
          </View>
        ) : null}
        {work ? (
          <Section title={t.mobileAdmin.dashboard.needsAttention}>
            <WorkPanel tab={tab} work={work} />
          </Section>
        ) : null}
        {workFailed ? <ErrorState onRetry={refresh} /> : null}
      </ScrollView>
    </Screen>
  );
}
