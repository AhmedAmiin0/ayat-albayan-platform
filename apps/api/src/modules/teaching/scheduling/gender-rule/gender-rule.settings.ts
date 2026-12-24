import { readSettings } from '@ab/settings';
import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  neverWritten,
  type ConfigChange,
  type ConfigRow,
} from '@/common/configuration/config-store/config-store.types';
import { ConfigStore } from '@/common/configuration/config-store/store/config-store.service';
import { GENDER_RULE_SECOND, type SecondQuestion } from './gender-rule.second.port';
import type { StoredAnswer, StoredRule } from './gender-rule.types';

const KEY = 'gender_rule';

/** The rows of the page, read anew each time, and their one writer (PATCH /settings moves them). */
@Injectable()
export class GenderRuleSettings {
  constructor(
    private readonly store: ConfigStore,
    @Optional() @Inject(GENDER_RULE_SECOND) readonly second?: SecondQuestion,
  ) {}

  async current(): Promise<StoredRule> {
    const { rows } = await this.store.fresh();
    const [rule, second] = [KEY, this.second?.key].map((key) => rows.find((r) => r.key === key));
    const on = readSettings(rule ? [rule] : []).gender_rule;
    return {
      rule: await this.answer({ key: KEY, value: on, row: rule }),
      second: this.second
        ? await this.answer({
            key: this.second.key,
            value: this.second.read(second?.value),
            row: second,
          })
        : null,
    };
  }

  write(changes: readonly ConfigChange[], actorId: string): Promise<void> {
    return this.store.set(changes, actorId);
  }

  private async answer<T>(held: {
    key: string;
    value: T;
    row: ConfigRow | undefined;
  }): Promise<StoredAnswer<T>> {
    const { key, value, row } = held;
    return { key, value, version: row?.version ?? 0, changed: await this.changed(row) };
  }

  private async changed(row: ConfigRow | undefined): Promise<StoredAnswer<unknown>['changed']> {
    if (!row?.updatedAt || neverWritten(row)) return null;
    const names = await this.store.names(row.updatedBy ? [row.updatedBy] : []);
    const [by = null] = names.values();
    return { at: row.updatedAt, by };
  }
}
