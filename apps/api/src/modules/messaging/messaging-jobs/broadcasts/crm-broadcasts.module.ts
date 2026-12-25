import { Module } from '@nestjs/common';
import { BroadcastDraftModule } from './draft';
import { BroadcastsListModule } from './list';
import { BroadcastReportModule } from './report';

/**
 * «الحملات» (docs/77-crm-campaigns-plan Task 4): every route behind @CrmSection('broadcasts')
 * (404 crm_section_off while crm_broadcasts_enabled is off), broadcast.send and the admin base.
 */
@Module({ imports: [BroadcastsListModule, BroadcastDraftModule, BroadcastReportModule] })
export class CrmBroadcastsModule {}
