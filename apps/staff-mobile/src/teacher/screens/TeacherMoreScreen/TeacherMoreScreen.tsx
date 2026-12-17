import { teacherName } from '@ab/schedule';
import type { TeacherGate } from '@ab/settings';
import { type Href, router } from 'expo-router';
import { AccountHeaderAvatar } from '@/account/components/AccountHeaderAvatar';
import { AccountRow } from '@/account/components/AccountRow';
import {
  t,
  BiometricSwitchRow,
  ListRow,
  Screen,
  ScreenHeader,
  InsetGroup,
  SignOutButton,
  locale,
  AppearancePicker,
  LanguageRow,
  usePermissions,
  type Can,
} from '@ab/mobile-kit';
import { ClockFormatPicker } from '@/more';
import { useTeacherMe } from '@/teacher/lib/queries';
import { useChatsOn } from '@/teacher/lib/use-chats-on';
import { meetingsOpen, useTeacherGateOpen } from '@/teacher/lib/teacher-pages';

type GateOpen = (gate: TeacherGate) => boolean;
interface Gates { open: GateOpen; chatsOn: boolean; can: Can }
interface MoreRow { title: string; href: Href; visible: (gates: Gates) => boolean }

const always = (): boolean => true;
const gated = (gate: TeacherGate) => ({ open }: Gates): boolean => open(gate);
const chatsAllowed = ({ chatsOn }: Gates): boolean => chatsOn;
const meetingsAllowed = ({ can }: Gates): boolean => meetingsOpen(can);
/** Statements live inside earnings; with earnings off they get their own row. */
const statementsAlone = ({ open }: Gates): boolean => !open('earnings') && open('statements');

/** Gated rows follow the academy's teacher page switches; meetings follow the meetings.* keys. */
const ROWS: readonly MoreRow[] = [
  // The bar holds five and students and the student chat have tabs: the WhatsApp inbox lives here.
  { title: t.availability.title, href: '/teacher/more/availability', visible: always },
  { title: t.nav.conversations, href: '/teacher/chats', visible: chatsAllowed },
  { title: t.teacherNav.payouts, href: '/teacher/more/earnings', visible: gated('earnings') },
  { title: t.teacherNav.statements, href: '/teacher/more/payouts', visible: statementsAlone },
  { title: t.mobile.feedback.title, href: '/teacher/more/feedback', visible: gated('feedback') },
  { title: t.mobileClassroom.meetingsRow, href: '/teacher/more/meetings', visible: meetingsAllowed },
];

/** Teacher more (R-TCH-02, R-TCH-04, R-MOB-02); availability is read-only, the admin edits it. */
export function TeacherMoreScreen() {
  const me = useTeacherMe();
  const open = useTeacherGateOpen();
  const chatsOn = useChatsOn();
  const can = usePermissions();
  return (
    <Screen scroll>
      <ScreenHeader
        title={t.mobile.more}
        subtitle={me.data && teacherName(me.data, locale)}
        trailing={<AccountHeaderAvatar href="/teacher/more/account" />}
      />
      <InsetGroup>
        <AccountRow href="/teacher/more/account" />
        {ROWS.filter((row) => row.visible({ open, chatsOn, can })).map((row) => (
          <ListRow key={row.title} title={row.title} onPress={() => router.push(row.href)} />
        ))}
      </InsetGroup>
      <AppearancePicker />
      <ClockFormatPicker />
      <BiometricSwitchRow />
      <LanguageRow />
      <SignOutButton />
    </Screen>
  );
}
