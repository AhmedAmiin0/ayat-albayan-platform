import { Button, Field, ScreenHeader, ErrorLine, KeyboardScroll } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { ButtonRow } from '@/core/ui/actions';
import type { EssentialOffSheetProps } from './EssentialOffSheet.types';
import { OffSheetFrame } from './OffSheetFrame';
import { useEssentialOffSheet } from './use-essential-off-sheet';

/** The OFF word must be typed exactly and the API logs it. */
export function EssentialOffSheet(props: EssentialOffSheetProps) {
  const {
    r,
    busy,
    error,
    onClose,
    titleRef,
    title,
    typedLabel,
    typed,
    setTyped,
    matches,
    confirm,
  } = useEssentialOffSheet(props);
  return (
    <OffSheetFrame onClose={onClose}>
      <KeyboardScroll contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}>
        <ScreenHeader
          size="h2"
          titleRef={titleRef}
          title={title}
          trailing={<Button variant="ghost" label={r.close} onPress={onClose} />}
        />
        <Note>{r.essentialBody}</Note>
        <Field
          label={typedLabel}
          value={typed}
          onChangeText={setTyped}
          autoCorrect={false}
          autoCapitalize="none"
          autoComplete="off"
        />
        <Note>{r.typedHint}</Note>
        <Note>{r.logLine}</Note>
        {error ? <ErrorLine message={error} /> : null}
        <ButtonRow>
          <Button
            variant="danger"
            label={r.turnOff}
            busy={busy}
            disabled={!matches}
            onPress={confirm}
          />
          <Button variant="secondary" label={r.cancel} onPress={onClose} />
        </ButtonRow>
      </KeyboardScroll>
    </OffSheetFrame>
  );
}
