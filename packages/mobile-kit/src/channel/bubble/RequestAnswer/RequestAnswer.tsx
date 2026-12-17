import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { space } from '../../../theme';
import { InlineConfirm } from '../../../ui/feedback/InlineConfirm';
import { Field } from '../../../ui/form/Field';
import { ButtonRow } from '../../../ui/layout/ButtonRow';
import { Button } from '../../../ui/primitives/Button';
import type { RequestAnswerProps } from './RequestAnswer.types';
import { useRequestAnswer } from './use-request-answer';

/**
 * The teacher's answer to a family's reschedule request (docs/72 Part 7 item 2): «accept» moves
 * the lesson, so it asks once in place; «decline» opens an optional note for the family.
 */
export function RequestAnswer(p: RequestAnswerProps) {
  const v = useRequestAnswer(p);
  if (v.step === 'accept') {
    return (
      <InlineConfirm
        message={t.studentChannel.cards.confirmAccept}
        confirmLabel={t.studentChannel.cards.accept}
        busy={p.pending === true}
        onConfirm={v.accept}
        onCancel={v.back}
      />
    );
  }
  return v.step === 'decline' ? (
    <View style={{ gap: space[2] }}>
      <Field label={t.studentChannel.cards.declineNote} value={v.note} onChangeText={v.setNote} />
      <ButtonRow>
        <Button
          label={t.studentChannel.cards.declineSend}
          variant="danger"
          disabled={p.pending}
          onPress={v.decline}
        />
        <Button label={t.common.cancel} variant="secondary" onPress={v.back} />
      </ButtonRow>
    </View>
  ) : (
    <ButtonRow>
      <Button
        label={t.studentChannel.cards.accept}
        disabled={p.pending}
        onPress={() => v.ask('accept')}
      />
      <Button
        label={t.studentChannel.cards.decline}
        variant="secondary"
        disabled={p.pending}
        onPress={() => v.ask('decline')}
      />
    </ButtonRow>
  );
}
