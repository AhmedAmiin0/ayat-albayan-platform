import { Button, ButtonRow, ErrorLine, FilterPills, Note, Section, t } from '@ab/mobile-kit';
import { PICK_SOURCES } from '@/core/lib/receipts/pick-file';
import { DatePickerField } from '@/core/ui/form/date-picker';
import type { SendPaperProps } from './SendPaper.types';
import { useSendPaper } from './use-send-paper';

/** One paper to the office: its kind, a picture or a PDF, and the last day written on it. */
export function SendPaper(props: SendPaperProps) {
  const s = useSendPaper(props);
  return (
    <Section title={t.hr.phone.papers.add}>
      <FilterPills
        items={s.kinds}
        value={s.kindId}
        onChange={s.setKind}
        accessibilityLabel={t.hr.phone.papers.kind}
        role="radiogroup"
        wrap
      />
      <Note>{t.hr.phone.papers.sourceHint}</Note>
      <ButtonRow>
        {PICK_SOURCES.map((source) => (
          <Button
            key={source}
            variant="secondary"
            label={t.hr.phone.papers.sources[source]}
            disabled={s.picking || s.sending}
            onPress={() => s.pick(source)}
          />
        ))}
      </ButtonRow>
      {s.picked === null ? null : <Note alert>{s.picked}</Note>}
      <DatePickerField
        label={t.hr.phone.papers.until}
        day={s.until}
        range={{ min: s.today }}
        onChange={s.setUntil}
        note={null}
        testID="paper-until"
      />
      {s.problem === null ? null : <ErrorLine message={s.problem} />}
      <Button
        label={s.sending ? t.hr.phone.papers.sending : t.hr.phone.papers.send}
        busy={s.sending}
        disabled={!s.ready}
        onPress={s.send}
      />
      <Button
        variant="ghost"
        label={t.common.cancel}
        disabled={s.sending}
        onPress={props.onCancel}
      />
    </Section>
  );
}
