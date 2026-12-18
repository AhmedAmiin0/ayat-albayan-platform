import { Module } from '@nestjs/common';
import { CommunicationsController } from './communications/communications.controller';
import { CommunicationsService } from './communications/communications.service';
import { NumbersConfig } from './config/numbers.config';
import { NumbersController } from './numbers.controller';
import { NumbersEffects } from './numbers.effects';
import { NumbersHealth } from './lines/numbers.health';
import { NumbersImport } from './import/numbers.import';
import { NumbersRepo } from './numbers.repo';
import { NumbersSecrets } from './config/numbers.secrets';
import { NumbersService } from './numbers.service';
import { NumbersSettings } from './numbers.settings';
import { NumbersEvolution } from './evolution/numbers-evolution';
import { EvolutionNumbersRepo } from './evolution/evolution-numbers.repo';
import { CrmSectionsModule } from '@/modules/messaging/crm';
import { TeacherChatModule } from './teacher-chat';
import { MetaAppSecretsRepo, MetaAppsLinks, MetaAppsRepo } from './meta-apps/store';

/**
 * Academy numbers (docs/23 §2c, phase 3): wa_numbers, the per-number Vault secrets, the import, parity
 * and the comms_source switch. Exports NumbersConfig (the line config port) and NumbersHealth (the line
 * check's per-number store) to WhatsappModule, which imports this module so the config loads first.
 * DB, settings and audit come from the global modules; RulesParity from the global NotificationRulesModule.
 * TeacherChatModule: the teacher chat mode and its number (docs/71 Part 2); CrmSectionsModule:
 * the the communication sections page switches (docs/77 §5).
 */
@Module({
  imports: [TeacherChatModule, CrmSectionsModule],
  controllers: [NumbersController, CommunicationsController],
  providers: [
    NumbersSettings,
    NumbersRepo,
    NumbersSecrets,
    NumbersConfig,
    NumbersEffects,
    NumbersService,
    NumbersImport,
    CommunicationsService,
    NumbersHealth,
    NumbersEvolution,
    EvolutionNumbersRepo,
    ...[MetaAppsRepo, MetaAppSecretsRepo, MetaAppsLinks],
  ],
  exports: [
    ...[NumbersConfig, NumbersHealth, NumbersEvolution, NumbersEffects],
    ...[MetaAppsRepo, MetaAppSecretsRepo, MetaAppsLinks],
  ],
})
export class NumbersModule {}
