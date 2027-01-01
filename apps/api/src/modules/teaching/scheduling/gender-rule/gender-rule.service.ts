import type { GenderRuleError, GenderRuleSave, GenderRuleView } from '@ab/settings';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigConflictError } from '@/common/configuration/config-store/config-store.types';
import { badRequest, httpError } from '@/common/http/errors';
import { TeacherFit } from '@/modules/people/teachers';
import { GenderRuleEditor } from './gender-rule.editor';
import { GenderRuleLog } from './gender-rule.log';
import { planRule } from './gender-rule.plan';
import { GenderRuleSettings } from './gender-rule.settings';
import type { RulePlan, StoredRule } from './gender-rule.types';

const refuse = (status: number, code: GenderRuleError) => httpError(status, code);

const asRefusal = (e: unknown): never => {
  throw e instanceof ConfigConflictError ? refuse(409, 'gender_rule_changed') : e;
};

const assertSavable = (plan: RulePlan, { confirmed }: GenderRuleSave): void => {
  if (plan.isStale) throw refuse(409, 'gender_rule_changed');
  if (plan.needsSecondYes && !confirmed) throw refuse(428, 'confirmation_required');
};

interface Around {
  mayChange: boolean;
  /** null: they could not be counted. */
  girls: number | null;
}

const shown = ({ rule, second }: StoredRule, { mayChange, girls }: Around): GenderRuleView => ({
  on: rule.value,
  changed: rule.changed,
  may_change: mayChange,
  second: second?.value ?? null,
  girls_with_man: girls,
});

/** GET and PUT /settings/gender-rule: who teaches the girls (docs/03 R-OPEN). */
@Injectable()
export class GenderRuleService {
  private readonly logger = new Logger(GenderRuleService.name);

  constructor(
    private readonly settings: GenderRuleSettings,
    private readonly editor: GenderRuleEditor,
    private readonly fit: TeacherFit,
    private readonly log: GenderRuleLog,
  ) {}

  async view(userId: string): Promise<GenderRuleView> {
    const [stored, mayChange, girls] = await Promise.all([
      this.settings.current(),
      this.editor.may(userId),
      this.girls(),
    ]);
    return shown(stored, { mayChange, girls });
  }

  /** The girls are counted after the write: a count that fails must never hold the switch. */
  async save(save: GenderRuleSave, userId: string): Promise<GenderRuleView> {
    if (!(await this.editor.may(userId))) throw refuse(403, 'system_admin_only');
    if (save.second && !this.settings.second) throw badRequest('validation_failed');
    const plan = planRule(await this.settings.current(), save, this.settings.second);
    assertSavable(plan, save);
    if (plan.writes.length > 0) await this.settings.write(plan.writes, userId).catch(asRefusal);
    if (Object.keys(plan.after).length > 0) await this.log.changed(plan, userId);
    const [stored, girls] = await Promise.all([this.settings.current(), this.girls()]);
    return shown(stored, { mayChange: true, girls });
  }

  private async girls(): Promise<number | null> {
    try {
      return await this.fit.girlsWithMan();
    } catch (e) {
      this.logger.warn(`girls with a man not counted: ${String(e)}`);
      return null;
    }
  }
}
