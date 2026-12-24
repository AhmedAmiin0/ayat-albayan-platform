import { Button, ButtonRow, ErrorLine, FilterPills, Note, Section, t } from '@ab/mobile-kit';
import { PICK_SOURCES } from '@/core/lib/receipts/pick-file';
import { DatePickerField } from '@/core/ui/form/date-picker';
import type { SendPaperProps } from './SendPaper.types';
import { useSendPaper } from './use-send-paper';

const M = t.hr.phone.papers;

/** One paper to the office: its kind, a picture or a PDF, and the last day written on it. */
export function SendPaper(props: SendPaperProps) {
  const s = useSendPaper(props);
  return (
    <Section title={M.add}>
      <FilterPills
        items={s.kinds}
        value={s.kindId}
        onChange={s.setKind}
        accessibilityLabel={M.kind}
        role="radiogroup"
        wrap
      />
      <Note>{M.sourceHint}</Note>
      <ButtonRow>
        {PICK_SOURCES.map((source) => (
          <Button
            key={source}
            variant="secondary"
            label={M.sources[source]}
            disabled={s.picking || s.sending}
            onPress={() => s.pick(source)}
          />
        ))}
      </ButtonRow>
      {s.picked === null ? null : <Note alert>{s.picked}</Note>}
      <DatePickerField
        label={M.until}
        day={s.until}
        range={{ min: s.today }}
        onChange={s.setUntil}
        note={null}
        testID="paper-until"
      />
      {s.problem === null ? null : <ErrorLine message={s.problem} />}
      <Button
        label={s.sending ? M.sending : M.send}
        busy={s.sending}
        disabled={!s.ready}
        onPress={s.send}
      />
    </Section>
  );
}
