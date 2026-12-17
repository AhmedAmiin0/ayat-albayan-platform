import { t } from '../../../lib/i18n/i18n';
import { ErrorLine } from '../../feedback/ErrorLine';
import { InlineConfirm } from '../../feedback/InlineConfirm';
import { ListRow } from '../../layout/ListRow';
import { InsetGroup } from '../../surface/Inset';
import { LanguageFrame } from './LanguageFrame';
import type { LanguageRowProps } from './LanguageRow.types';
import { QuietSwitch } from './QuietSwitch';
import { useLanguageRow } from './use-language-row';

/** Strings load once at start, so switching restarts the app; signed in, the profile goes first. */
export function LanguageRow({ compact }: LanguageRowProps) {
  const { other, asking, busy, note, ask, cancel, confirm } = useLanguageRow();
  return (
    <LanguageFrame compact={compact}>
      {compact ? (
        <QuietSwitch other={other} onPress={ask} />
      ) : (
        <InsetGroup>
          <ListRow title={t.language[other]} onPress={ask} />
        </InsetGroup>
      )}
      {asking ? (
        <InlineConfirm
          message={t.language.restart}
          onConfirm={confirm}
          onCancel={cancel}
          busy={busy}
          tone={compact ? 'secondary' : undefined}
        />
      ) : null}
      {note ? <ErrorLine message={note} /> : null}
    </LanguageFrame>
  );
}
