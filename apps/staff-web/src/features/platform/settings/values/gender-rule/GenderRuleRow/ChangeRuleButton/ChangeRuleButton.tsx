import { Button, t } from '@ab/web-kit';
import { changeName } from './change-rule-button.helpers';
import type { ChangeRuleButtonProps } from './ChangeRuleButton.types';

/** Stands where the other rows have their menu, for who may change the rule. */
export function ChangeRuleButton({ view, onOpen }: ChangeRuleButtonProps) {
  if (!view?.may_change) return null;
  return (
    <Button
      size="sm"
      variant="ghost"
      aria-haspopup="dialog"
      aria-label={changeName(view)}
      onClick={onOpen}
    >
      {t.genderRule.change}
    </Button>
  );
}
