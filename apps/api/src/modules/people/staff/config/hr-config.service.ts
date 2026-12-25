import { HR_SWITCH_KEY, hrPartBuilt, type HrSwitch } from '@ab/settings';
import {
  HR_PART_NEEDS_ERROR,
  HR_PART_NOT_BUILT,
  hrValueRows,
  type HrPartToggle,
  type HrSettingsView,
  type HrValuesPatch,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { AuditService, type AuditEntry } from '@/common/audit/audit.service';
import { SINGLETON_ENTITY_ID } from '@/common/audit/singleton-entity';
import { httpError } from '@/common/http/errors';
import { HrConfigSettings } from './hr-config.settings';

const partOf = (view: HrSettingsView, name: HrSwitch | null | undefined) =>
  view.parts.find((p) => p.part === name);

/** Only the needed part's own switch counts, so the parts can be set before the module is on. */
const waitsForAnother = (view: HrSettingsView, name: HrSwitch): boolean =>
  partOf(view, partOf(view, name)?.needs)?.on === false;

/** Why this part cannot be turned on now, or null. */
function onProblem(view: HrSettingsView, name: HrSwitch): string | null {
  if (name !== 'module' && !hrPartBuilt(name)) return HR_PART_NOT_BUILT;
  return waitsForAnother(view, name) ? HR_PART_NEEDS_ERROR : null;
}

/**
 * GET and writes of /hr/settings (docs/81-hr.md §1, §2), each write audited. Turning a part off
 * leaves the switch of a part built on it as it is: that part is not live until this one is back.
 */
@Injectable()
export class HrConfigService {
  constructor(
    private readonly settings: HrConfigSettings,
    private readonly audit: AuditService,
  ) {}

  view(): Promise<HrSettingsView> {
    return this.settings.view();
  }

  async setPart({ part, on }: HrPartToggle, actorId: string): Promise<HrSettingsView> {
    const view = await this.settings.view();
    const problem = on ? onProblem(view, part) : null;
    if (problem) throw httpError(409, problem);
    await this.settings.write({ [HR_SWITCH_KEY[part]]: on }, actorId);
    const was = partOf(view, part)?.on ?? view.on;
    await this.log(actorId, {
      action: 'hr_part',
      before: { part, on: was },
      after: { part, on },
    });
    return this.settings.view();
  }

  async saveValues(patch: HrValuesPatch, actorId: string): Promise<HrSettingsView> {
    const view = await this.settings.view();
    await this.settings.write(hrValueRows(patch), actorId);
    const before = Object.fromEntries(
      Object.entries(view).filter(([name]) => Object.hasOwn(patch, name)),
    );
    await this.log(actorId, { action: 'hr_values', before, after: patch });
    return this.settings.view();
  }

  private log(
    actorId: string,
    entry: Pick<AuditEntry, 'action' | 'before' | 'after'>,
  ): Promise<void> {
    return this.audit.record({
      actorId,
      entity: 'settings',
      entityId: SINGLETON_ENTITY_ID,
      ...entry,
    });
  }
}
