import { View } from 'react-native';
import { t, FilterPills, Screen } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { SubScreenHeader } from '@/ops/shared/SubScreenHeader';
import { ValueSheet } from '@/ops/values/sheet/ValueSheet';
import { ValuesGroup } from './ValuesGroup';
import { useValuesScreen } from './use-values-screen';

/** docs/26b §2, §4; R-MSG-01: scalars need settings.write, one key per save; the rest read-only. */
export function ValuesScreen() {
  const s = useValuesScreen();
  return (
    <Screen>
      <SubScreenHeader title={t.mobileValues.title} />
      <FilterPills
        role="radiogroup"
        accessibilityLabel={t.mobileValues.groupsLabel}
        items={s.chips}
        value={s.group}
        onChange={s.pickGroup}
      />
      {s.canWrite ? null : <Note>{t.mobileValues.readOnly}</Note>}
      {s.notice ? (
        <View accessibilityLiveRegion="polite">
          <Note>{s.notice}</Note>
        </View>
      ) : null}
      <ValuesGroup
        group={s.group}
        settings={s.settings}
        isError={s.isError}
        onRetry={s.retry}
        canWrite={s.canWrite}
        onOpen={s.setOpen}
      />
      {s.settings && s.open ? (
        <ValueSheet
          valueKey={s.open}
          saved={s.settings[s.open]}
          canWrite={s.canWrite}
          meta={s.meta?.[s.open]}
          onSaved={s.saved}
          onClose={s.close}
          onDescribed={s.setNotice}
        />
      ) : null}
    </Screen>
  );
}
