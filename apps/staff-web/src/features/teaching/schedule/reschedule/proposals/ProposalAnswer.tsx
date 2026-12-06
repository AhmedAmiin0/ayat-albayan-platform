import type { ReactNode } from 'react';
import { Button, FormAlert, ButtonRow, t } from '@ab/web-kit';
import { lessonErrorText } from '@/features/teaching/schedule/api';
import type { ProposalWords } from './proposal-words';

interface ProposalAnswerProps {
  words: ProposalWords;
  busy: boolean;
  /** The last failed approval, if any. */
  error: unknown;
  /** The decline's form: it draws the decline's own issues here. */
  frame: ReactNode;
  /** The family's request only: the note they read with a decline. */
  note: ReactNode;
  /** The button that sends the decline's form. */
  reject: ReactNode;
  onApprove: () => void;
  /** A family's request opens the move form on the week they asked for. */
  onPickOther: () => void;
}

const P = t.lessons.proposal;

export function ProposalAnswer(props: ProposalAnswerProps) {
  const { words, busy, error, frame, note, reject, onApprove, onPickOther } = props;
  return (
    <>
      {error ? <FormAlert>{lessonErrorText(error)}</FormAlert> : null}
      {frame}
      {words.family && note}
      <ButtonRow>
        <Button type="button" disabled={busy} onClick={onApprove}>
          {P.approve}
        </Button>
        {words.family && (
          <Button type="button" variant="secondary" disabled={busy} onClick={onPickOther}>
            {P.pickOther}
          </Button>
        )}
        {reject}
      </ButtonRow>
      {words.family && <p className="text-xs text-ink-3">{P.pickOtherHint}</p>}
    </>
  );
}
