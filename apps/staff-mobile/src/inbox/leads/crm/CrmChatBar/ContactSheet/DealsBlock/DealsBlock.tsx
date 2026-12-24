import { View } from 'react-native';
import { AppText, Button, space, t, type, useTheme } from '@ab/mobile-kit';
import type { DealsBlockProps } from './DealsBlock.types';
import { useDealsBlock } from './use-deals-block';

/** The deals block: each deal's title, stage and owner, and a way back to it in the pipeline. */
export function DealsBlock(props: DealsBlockProps) {
  const { color } = useTheme();
  const v = useDealsBlock(props);
  if (!v.shown) return null;
  return (
    <View testID="crm-deals" style={{ gap: space[2] }}>
      <AppText style={{ fontFamily: type.ui[600], color: color.ink }}>
        {t.crm.pipeline.deals.block}
      </AppText>
      {v.empty ? (
        <AppText style={{ fontSize: type.size.sm, color: color.ink3 }}>
          {t.crm.pipeline.deals.none}
        </AppText>
      ) : null}
      {v.deals.map(({ deal, line }) => (
        <View key={deal.deal_id} style={{ gap: space[1] }}>
          <AppText style={{ color: color.ink }}>{deal.title}</AppText>
          <AppText style={{ fontSize: type.size.sm, color: color.ink3 }}>{line}</AppText>
          <Button
            label={t.crm.pipeline.deals.open}
            variant="secondary"
            accessibilityLabel={`${t.crm.pipeline.deals.open}: ${deal.title}`}
            onPress={() => props.onOpen(deal)}
          />
        </View>
      ))}
    </View>
  );
}
