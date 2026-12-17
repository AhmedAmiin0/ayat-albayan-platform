import { View } from 'react-native';
import {
  AppText,
  Button,
  ErrorLine,
  FilterPills,
  InlineConfirm,
  InsetGroup,
  ListRow,
  Notice,
  Section,
  space,
  t,
} from '@ab/mobile-kit';
import type { PricePlanSectionProps } from './PricePlanSection.types';
import { usePricePlanSection } from './use-price-plan-section';

/** Old students keep their version until an admin moves them here (docs/71 Part 4). */
export function PricePlanSection(props: PricePlanSectionProps) {
  const { view: v, ...s } = usePricePlanSection(props);
  if (v === null) return null;
  return (
    <Section title={t.mobilePriceLists.plan.title}>
      <View style={{ gap: space[3] }}>
        <InsetGroup>
          <ListRow
            title={t.mobilePriceLists.plan.pinned}
            trailing={<AppText style={s.valueStyle}>{v.pinnedText}</AppText>}
            subtitle={v.notPinned ? t.mobilePriceLists.plan.notPinnedHint : undefined}
          />
          <ListRow
            title={t.mobilePriceLists.plan.current}
            trailing={<AppText style={s.valueStyle}>{v.currentText}</AppText>}
          />
        </InsetGroup>
        {s.notice === null ? null : <Notice message={s.notice} />}
        {s.failed ? <ErrorLine message={t.mobilePriceLists.plan.failed} /> : null}
        {s.picking ? (
          <FilterPills
            items={v.pills}
            value={s.picked}
            onChange={s.pick}
            accessibilityLabel={t.mobilePriceLists.plan.pick}
            role="radiogroup"
            wrap
          />
        ) : (
          <Button variant="secondary" label={t.mobilePriceLists.plan.change} onPress={s.open} />
        )}
        {v.question === null ? null : (
          <InlineConfirm
            message={v.question}
            confirmLabel={t.mobilePriceLists.plan.confirmButton}
            busy={s.busy}
            onConfirm={s.confirm}
            onCancel={s.close}
          />
        )}
        {v.cancelOnly ? (
          <Button variant="secondary" label={t.common.cancel} onPress={s.close} />
        ) : null}
      </View>
    </Section>
  );
}
