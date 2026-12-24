import { View } from 'react-native';
import {
  AppText,
  Button,
  ErrorLine,
  Field,
  FilterPills,
  space,
  t,
  type,
  useTheme,
} from '@ab/mobile-kit';
import { SearchField } from '@/core/ui/form/SearchField';
import type { DealFormProps } from './DealForm.types';
import { useDealForm } from './use-deal-form';

/** Find a contact, name the deal, pick its stage, save; the checks show once a save was tried. */
export function DealForm(props: DealFormProps) {
  const { color } = useTheme();
  const f = useDealForm(props);
  return (
    <View style={{ gap: space[3] }}>
      <AppText style={{ fontFamily: type.ui[600], color: color.ink }}>
        {t.crm.pipeline.deals.contact}
      </AppText>
      <SearchField label={t.crm.pipeline.deals.contactSearch} onSearch={f.search} />
      {f.noContact ? (
        <AppText style={{ color: color.ink3 }}>{t.crm.pipeline.deals.noContact}</AppText>
      ) : null}
      <FilterPills
        role="radiogroup"
        wrap
        items={f.contacts}
        value={f.contact}
        onChange={f.pickContact}
        accessibilityLabel={t.crm.pipeline.deals.contact}
      />
      {f.errors?.contact ? <ErrorLine message={f.errors.contact} /> : null}
      <Field
        label={t.crm.pipeline.deals.title}
        value={f.title}
        onChangeText={f.changeTitle}
        maxLength={60}
      />
      {f.errors?.title ? <ErrorLine message={f.errors.title} /> : null}
      <AppText style={{ fontFamily: type.ui[600], color: color.ink }}>
        {t.crm.pipeline.deals.stage}
      </AppText>
      <FilterPills
        role="radiogroup"
        wrap
        items={f.stages}
        value={f.stage}
        onChange={f.pickStage}
        accessibilityLabel={t.crm.pipeline.deals.stage}
      />
      {f.failed ? <ErrorLine message={t.crm.pipeline.deals.failed} /> : null}
      <Button label={t.crm.pipeline.deals.save} variant="primary" busy={f.busy} onPress={f.save} />
    </View>
  );
}
