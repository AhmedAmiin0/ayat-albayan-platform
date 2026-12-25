import { Module } from '@nestjs/common';
import { RolesModule } from '@/modules/people/roles';
import { TeachersModule } from '@/modules/people/teachers';
import { GenderRuleController } from './gender-rule.controller';
import { GenderRuleEditor } from './gender-rule.editor';
import { GenderRuleLog } from './gender-rule.log';
import { GenderRuleRepo } from './gender-rule.repo';
import { GenderRuleService } from './gender-rule.service';
import { GenderRuleSettings } from './gender-rule.settings';

@Module({
  imports: [RolesModule, TeachersModule],
  controllers: [GenderRuleController],
  providers: [
    GenderRuleEditor,
    GenderRuleLog,
    GenderRuleRepo,
    GenderRuleService,
    GenderRuleSettings,
  ],
})
export class GenderRuleModule {}
