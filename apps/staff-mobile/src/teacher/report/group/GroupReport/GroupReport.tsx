import { StudentFormContext } from '@ab/client-core';
import { ScrollView } from 'react-native';
import { BackButton, KeyboardFrame, ScreenHeader } from '@ab/mobile-kit';
import type { GroupReportProps } from './GroupReport.types';
import { LaterAsk } from './LaterAsk';
import { StudentForm } from './StudentForm';
import { StudentRow } from './StudentRow';
import { useGroupReport } from './use-group-report';

/**
 * A lesson's forms, one student at a time, under a title that stays and names the open one. The
 * other forms stay mounted and hidden, so a text still unsaved, a save on its way and an open edit
 * all outlive a change of student. One student stands in the same place without the row, so the
 * form also outlives a second one who joins.
 */
export function GroupReport(props: GroupReportProps) {
  const { scroll } = props;
  const { steps, lines, title, heading, portOf } = useGroupReport(props);
  return (
    <>
      <ScreenHeader
        title={title}
        titleRef={heading}
        subtitle={props.subtitle}
        leading={<BackButton onPress={props.back} />}
      />
      <KeyboardFrame style={{ flex: 1 }}>
        <ScrollView
          ref={scroll}
          testID="report-scroll"
          style={{ flex: 1, marginHorizontal: -16 }}
          contentContainerStyle={{ gap: 32, paddingHorizontal: 16, paddingBottom: 48 }}
          keyboardShouldPersistTaps="handled"
        >
          {lines ? <StudentRow steps={steps} lines={lines} /> : null}
          {props.entries.map((entry) => (
            <StudentFormContext key={entry.report.id} value={portOf(entry)}>
              <StudentForm shown={entry.student.id === steps.current?.id}>
                {props.children(entry)}
              </StudentForm>
            </StudentFormContext>
          ))}
        </ScrollView>
      </KeyboardFrame>
      {lines ? <LaterAsk asks={steps.asks} words={lines.leave} onStay={steps.stay} /> : null}
    </>
  );
}
