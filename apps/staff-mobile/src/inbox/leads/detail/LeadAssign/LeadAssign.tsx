import { View } from 'react-native';
import { t, AppText, Button, FilterPills, ErrorLine } from '@ab/mobile-kit';
import type { LeadView } from '@ab/shared';
import { useLeadAssign } from './use-lead-assign';

/** Admin with leads.assign; none takes the lead back; the lists refetch. */
export function LeadAssign({ lead }: { lead: LeadView }) {
  const s = useLeadAssign(lead);
  if (!s.allowed) return null;
  return (
    <View style={{ gap: 4 }}>
      <AppText style={s.titleStyle}>{t.mobileLeads.assignTitle}</AppText>
      {s.isError ? (
        <>
          <ErrorLine message={t.mobileLeads.peopleFailed} />
          <Button variant="secondary" label={t.mobile.retry} onPress={s.retry} />
        </>
      ) : (
        <FilterPills
          wrap
          role="radiogroup"
          accessibilityLabel={s.label}
          items={s.items}
          value={s.current}
          onChange={s.onChange}
        />
      )}
      {s.save.isError ? <ErrorLine message={t.common.error} /> : null}
      {s.save.isSuccess ? (
        <AppText accessibilityLiveRegion="polite" style={s.savedStyle}>
          {t.mobileLeads.assignRowSaved}
        </AppText>
      ) : null}
    </View>
  );
}
