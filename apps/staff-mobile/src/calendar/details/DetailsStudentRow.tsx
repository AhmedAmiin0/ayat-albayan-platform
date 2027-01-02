import { subscriptionStatusStyle, type Glyph, type Tone } from '@ab/money';
import { pushInTab } from '@/core/nav/back-within';
import { Pressable, View } from 'react-native';
import { useStudentHref, useTreeBase } from '@/core/nav/tree-base';
import {
  t,
  type,
  useTheme,
  AppText,
  Button,
  Chevron,
  Ltr,
  StatusChip,
  useNow,
  usePermissions,
} from '@ab/mobile-kit';
import {
  reportHref,
  reportState,
  studentHref,
  type DetailsLesson,
  type DetailsStudent,
  type ReportState,
} from './details-text';
import type { StaffTree as DetailsRole } from '@ab/client-core';
import { StudentPackageLine } from './StudentPackageLine';
import { DetailsChat } from './DetailsChat';

const REPORT: Record<ReportState, { tone: Tone; glyph: Glyph }> = {
  submitted: { tone: 'ok', glyph: 'fill' },
  draft: { tone: 'act', glyph: 'half' },
  none: { tone: 'act', glyph: 'hollow' },
};

/** Nothing when none applies. */
interface StudentChipsProps {
  unpaid: boolean;
  free: boolean;
  report: ReportState | null;
}

function StudentChips({ unpaid, free, report }: StudentChipsProps) {
  if (!unpaid && !free && !report) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {unpaid ? <StatusChip {...subscriptionStatusStyle.unpaid} label={t.subscriptions.unpaidFlag} size="sm" /> : null}
      {free ? <StatusChip tone="neutral" glyph="hollow" label={t.lessons.place.freeMark} size="sm" /> : null}
      {report ? <StatusChip {...REPORT[report]} label={t.lessons.sheet.report[report]} size="sm" /> : null}
    </View>
  );
}

interface DetailsStudentRowProps {
  lesson: DetailsLesson;
  student: DetailsStudent;
  role: DetailsRole;
  /** Closes the sheet before a tap navigates. */
  onLeave: () => void;
  /** This student's own file is the screen under the sheet: the name stays plain. */
  here?: boolean;
}

/** No phone shown here; a viewer with inbox.read gets one tap to the family's chat. */
export function DetailsStudentRow({
  lesson,
  student,
  role,
  onLeave,
  here = false,
}: DetailsStudentRowProps) {
  const { color } = useTheme();
  const canBook = usePermissions()('booking.write');
  const now = useNow();
  const base = useTreeBase();
  const inStack = useStudentHref();
  const href = here ? null : studentHref(role, student, base);
  const go = (to: string) => {
    onLeave();
    pushInTab(inStack(to));
  };
  // The unpaid flag is the admin's (no teacher screen shows it today).
  const unpaid = role === 'admin' && student.unpaid === true;
  const report = role === 'sales' ? null : reportState(lesson, student, now);
  const toReport = role === 'admin' ? reportHref(role, lesson, student) : null;
  const name = (
    <>
      <AppText
        style={{
          flexShrink: 1,
          fontFamily: type.ui[600],
          fontSize: type.size.body,
          lineHeight: type.lineHeight(type.size.body),
          color: color.ink,
        }}
      >
        {student.name}
      </AppText>
      <Ltr style={{ fontFamily: type.ui[500], fontSize: type.size['2xs'], color: color.ink3 }}>
        {student.code}
      </Ltr>
    </>
  );
  const line = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    minHeight: 44,
  };
  return (
    <View style={{ gap: 4 }}>
      {href ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.lessons.sheet.openStudent.replace('{name}', student.name)}
          onPress={() => go(href)}
          style={({ pressed }) => [line, pressed ? { opacity: 0.7 } : null]}
        >
          {name}
          <View style={{ flex: 1 }} />
          <Chevron to="next" color={color.ink3} size={16} />
        </Pressable>
      ) : (
        <View style={line}>{name}</View>
      )}
      <StudentChips unpaid={unpaid} free={canBook && student.free === true} report={report} />
      {role === 'admin' ? <StudentPackageLine studentId={student.id} /> : null}
      {/* The student file under the sheet already holds the family's chat. */}
      {role === 'teacher' || here ? null : (
        <DetailsChat
          role={role}
          who="student"
          id={student.id}
          name={student.name}
          onLeave={onLeave}
        />
      )}
      {toReport ? (
        <View>
          <Button
            variant="secondary"
            label={t.reports.view}
            accessibilityLabel={`${t.reports.view} — ${student.name}`}
            onPress={() => go(toReport)}
          />
        </View>
      ) : null}
    </View>
  );
}
