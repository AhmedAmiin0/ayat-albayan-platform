import { t } from '../../../../lib/i18n/i18n';
import { Button, ListRow, Sheet } from '../../../../ui';
import type { SurahPickerProps } from './SurahPicker.types';
import { useSurahPicker } from './use-surah-picker';

/** The surah picker: a sheet of the surahs, each with the page it starts on. */
export function SurahPicker(props: SurahPickerProps) {
  const p = useSurahPicker(props);
  return (
    <>
      <Button label={t.mushaf.pickSurah} variant="ghost" onPress={p.show} />
      <Sheet
        open={p.open}
        onClose={p.hide}
        testID="mushaf-surah-sheet"
        label={t.mushaf.surahs}
        title={t.mushaf.surahs}
        size="large"
        surface="page"
        scroll
      >
        {p.rows.map((row) => (
          <ListRow
            key={row.surah}
            title={row.name}
            meta={row.page}
            onPress={() => p.pick(row.surah)}
          />
        ))}
      </Sheet>
    </>
  );
}
