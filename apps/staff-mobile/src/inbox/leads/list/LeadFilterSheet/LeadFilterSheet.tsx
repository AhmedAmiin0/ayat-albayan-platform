import { Modal, ScrollView } from 'react-native';
import { t, Button, Screen, ScreenHeader } from '@ab/mobile-kit';
import { activeFilterCount, NO_FILTERS } from '@/inbox/leads/list/lead-filters';
import { LeadFilterGroups } from './LeadFilterGroups';
import { sheetResultsLabel } from './lead-filter-options';
import type { LeadFilterSheetProps } from './LeadFilterSheet.types';

/** Mirrors the web LeadFilterFields; bulk assignment needs leads.assign. */
export function LeadFilterSheet(props: LeadFilterSheetProps) {
  const { visible, filters, total, onChange, onClose } = props;
  const count = activeFilterCount(filters);
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <Screen sheet>
        <ScreenHeader
          title={t.mobileLeads.filterTitle}
          trailing={
            count ? (
              <Button
                variant="ghost"
                label={t.mobileLeads.clearFilters}
                onPress={() => onChange(NO_FILTERS)}
              />
            ) : undefined
          }
        />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 16, paddingBottom: 16 }}>
          <LeadFilterGroups {...props} />
        </ScrollView>
        <Button label={sheetResultsLabel(total)} onPress={onClose} />
      </Screen>
    </Modal>
  );
}
