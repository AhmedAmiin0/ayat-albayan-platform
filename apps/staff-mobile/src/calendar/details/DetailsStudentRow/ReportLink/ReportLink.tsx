import { View } from 'react-native';
import { t, Button } from '@ab/mobile-kit';

export function ReportLink({ name, onPress }: { name: string; onPress: () => void }) {
  return (
    <View>
      <Button
        variant="secondary"
        label={t.reports.view}
        accessibilityLabel={`${t.reports.view} — ${name}`}
        onPress={onPress}
      />
    </View>
  );
}
