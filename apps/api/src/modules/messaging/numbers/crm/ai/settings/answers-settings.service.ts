import type { CrmAnswerSettings, CrmAnswerSettingsSave } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { AuditService } from '@/common/audit/audit.service';
import { SINGLETON_ENTITY_ID } from '@/common/audit/singleton-entity';
import { httpError } from '@/common/http/errors';
import { AnswersKey } from './answers-key';
import { AnswersSettings } from './answers.settings';
import { settingsView, settingsWrite } from './answers-settings.mapper';

/** GET / PUT /crm/answers/settings; the provider key is changed in the integrations page only. */
@Injectable()
export class AnswersSettingsService {
  constructor(
    private readonly settings: AnswersSettings,
    private readonly key: AnswersKey,
    private readonly audit: AuditService,
  ) {}

  async view(): Promise<CrmAnswerSettings> {
    return settingsView(await this.settings.read(), this.key.state());
  }

  async save(body: CrmAnswerSettingsSave, actorId: string): Promise<CrmAnswerSettings> {
    if (body.mode === 'auto') throw httpError(409, 'answers_auto_not_ready');
    const before = await this.view();
    await this.settings.write(settingsWrite(body), actorId);
    const { tone: _old, ...was } = before;
    const { tone, ...now } = body;
    await this.audit.record({
      actorId,
      entity: 'settings',
      entityId: SINGLETON_ENTITY_ID,
      action: 'answers_settings',
      before: was,
      after: { ...now, tone_length: tone.length },
    });
    return this.view();
  }
}
