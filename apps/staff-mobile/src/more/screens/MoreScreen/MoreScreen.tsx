import type { Permission } from '@ab/catalog';
import { router } from 'expo-router';
import { View } from 'react-native';
import { AccountHeaderAvatar } from '@/account/components/AccountHeaderAvatar';
import { AccountRow } from '@/account/components/AccountRow';
import {
  t,
  BiometricSwitchRow,
  Button,
  ListRow,
  Screen,
  ScreenHeader,
  InsetGroup,
  AppearancePicker,
  LanguageRow,
} from '@ab/mobile-kit';
import { SalesSection } from '@/sales/sales/components/SalesSection';
import { AdminOpsSection } from '@/more/sections/AdminOpsSection';
import { ClockFormatPicker } from '@/more/appearance/ClockFormatPicker';
import { ClassroomSection } from '@/more/sections/ClassroomSection';
import { FinanceSection } from '@/more/sections/FinanceSection';
import { MoneySection } from '@/more/sections/MoneySection';
import { useMoreScreen } from './use-more-screen';

/** R-MOB-02, R-ACC-01. */
export function MoreScreen({ can = () => true }: { can?: (permission: Permission) => boolean }) {
  const { leaving, logout, crmRows } = useMoreScreen(can);
  return (
    <Screen scroll>
      <ScreenHeader title={t.mobile.more} trailing={<AccountHeaderAvatar href="/more/account" />} />
      <InsetGroup testID="more-main">
        {/* The account entry is for every role; the rest by permission. */}
        <AccountRow href="/more/account" />
        {crmRows.map((row) => (
          <ListRow key={row.href} title={row.title} onPress={() => router.push(row.href)} />
        ))}
        {/* Dynamic roles: each list shows only when the held role grants it. */}
        {can('teachers.read') && (
          <ListRow title={t.nav.teachers} onPress={() => router.push('/more/teachers')} />
        )}
        {can('applicants.read') && (
          <ListRow
            title={t.nav.jobApplicants}
            onPress={() => router.push('/more/job-applicants')}
          />
        )}
        {can('feedback.read') && (
          <ListRow title={t.mobile.feedback.title} onPress={() => router.push('/more/feedback')} />
        )}
        {can('pricing.read') && (
          <ListRow title={t.pricing.title} onPress={() => router.push('/more/pricing')} />
        )}
        {can('users.read') && (
          <ListRow title={t.users.nav} onPress={() => router.push('/more/users')} />
        )}
      </InsetGroup>
      <SalesSection can={can} />
      <MoneySection can={can} />
      <AdminOpsSection can={can} />
      <FinanceSection can={can} />
      <ClassroomSection can={can} />
      <AppearancePicker />
      <ClockFormatPicker />
      <BiometricSwitchRow />
      <LanguageRow />
      <View style={{ alignItems: 'flex-start' }}>
        <Button variant="ghost" label={t.auth.logout} onPress={logout} busy={leaving} />
      </View>
    </Screen>
  );
}
