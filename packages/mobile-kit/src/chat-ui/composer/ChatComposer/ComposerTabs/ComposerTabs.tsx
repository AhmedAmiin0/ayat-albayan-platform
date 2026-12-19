import { Pressable, View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText } from '../../../../ui/primitives/AppText';
import type { ComposerTabsProps } from '../ChatComposer.types';
import { useComposerTabs } from './use-composer-tabs';

/** The write modes as a tablist, the chosen one underlined; nothing for a single mode. */
export function ComposerTabs(props: ComposerTabsProps) {
  const tabs = useComposerTabs(props);
  if (tabs.items.length < 2) return null;
  return (
    <View accessibilityRole="tablist" accessibilityLabel={t.inbox.composer.kind} style={tabs.row}>
      {tabs.items.map((tab) => (
        <Pressable
          key={tab.key}
          accessibilityRole="tab"
          accessibilityLabel={tab.label}
          accessibilityState={{ selected: tab.selected }}
          onPress={tab.onSelect}
          style={tabs.tabStyle(tab.selected)}
        >
          <AppText style={tabs.textStyle(tab.selected)}>{tab.label}</AppText>
        </Pressable>
      ))}
    </View>
  );
}
