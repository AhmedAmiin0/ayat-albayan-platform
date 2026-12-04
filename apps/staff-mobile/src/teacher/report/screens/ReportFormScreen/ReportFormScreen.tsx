import type { ComponentProps } from 'react';
import { ScrollView, View } from 'react-native';
import { t, BackButton, ErrorState, KeyboardFrame, Screen, ScreenHeader } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { ReportEntryCard } from '@/teacher/report/components/ReportEntryCard';
import { ReportEntryCardV2 } from '@/teacher/report/v2';
import type { ReportFormScreenProps } from './ReportFormScreen.types';
import { useReportFormScreen } from './use-report-form-screen';

/** The report's own form: the new one (form_version 2), else the Google Form's (v1, unchanged). */
function EntryForm(p: ComponentProps<typeof ReportEntryCard>) {
  return p.entry.report.form_version === 2 ? (
    <ReportEntryCardV2 form={p.form} entry={p.entry} tz={p.tz} />
  ) : (
    <ReportEntryCard {...p} />
  );
}

/** Same questions, rules and API as the web form (R-REP-01/02, R-MOB-02); offline sends nothing. */
export function ReportFormScreen({ list = '/teacher/reports' }: ReportFormScreenProps) {
  const { form, data, tz, scroll, titled, subtitle, errorText, back, retry } =
    useReportFormScreen(list);
  const fallback = form.isError ? (
    <ErrorState onRetry={retry} message={errorText} />
  ) : (
    <Note>{t.common.loading}</Note>
  );
  return (
    <Screen>
      <ScreenHeader
        title={t.reports.formTitle}
        subtitle={subtitle}
        leading={<BackButton onPress={back} />}
      />
      {data ? (
        <KeyboardFrame style={{ flex: 1 }}>
          <ScrollView
            ref={scroll}
            style={{ flex: 1, marginHorizontal: -16 }}
            contentContainerStyle={{ gap: 32, paddingHorizontal: 16, paddingBottom: 48 }}
            keyboardShouldPersistTaps="handled"
          >
            {data.entries.map((entry) => (
              // Seeded once per server version: a newer version (sent elsewhere) reseeds the card.
              <View key={`${entry.report.id}:${entry.report.version}`} style={{ gap: 12 }}>
                {titled ? (
                  <ScreenHeader
                    title={t.reports.entryFor.replace('{name}', entry.student.name)}
                    trailing={null}
                  />
                ) : null}
                <EntryForm form={data} entry={entry} tz={tz} scroll={scroll} />
              </View>
            ))}
          </ScrollView>
        </KeyboardFrame>
      ) : (
        fallback
      )}
    </Screen>
  );
}
