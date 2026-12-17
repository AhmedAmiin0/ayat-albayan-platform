import { Module } from '@nestjs/common';
import { SalesModule } from '@/modules/sales/sales/sales.module';
import { InboxModule } from '@/modules/messaging/inbox/inbox.module';
import { CallAccess } from './access/call-access';
import { CallsGate } from './access/calls-gate';
import { CallsSettings } from './calls.settings';
import { CallEvents, CALL_EVENTS } from './flow/call-events.service';
import { CallFlows } from './flow/call-flows';
import { CallsKit } from './flow/call-kit';
import { CallPermissions } from './flow/call-permission.service';
import { CallsNumberPermission } from './flow/calls-number-permission';
import { CallReads } from './flow/call-reads.service';
import { CallsSweeper } from './flow/calls.sweeper';
import { InboundCalls } from './flow/inbound.service';
import { OutboundCalls } from './flow/outbound.service';
import { CallPermissionController } from './http/call-permission.controller';
import { CallsController } from './http/calls.controller';
import { CALLS_API } from './kapso/calls-api';
import { KapsoCallsApi } from './kapso/kapso-calls';
import { CallLessonsRepo } from './store/call-lessons.repo';
import { CallsNumberRepo } from './store/calls-number.repo';
import { CallsRepo } from './store/calls.repo';

/**
 * WhatsApp voice calls from the chat number (docs/28), dark behind whatsapp_calls_enabled. InboxModule
 * brings the outbox (the permission request), the chats and the teacher scopes; SalesModule the sales
 * scopes; the global WhatsappModule the send gate and message views (a calls number's permission
 * request, docs/28 §10). CALL_EVENTS is the port WebhookModule feeds the parsed `calls` items into.
 */
@Module({
  imports: [InboxModule, SalesModule],
  controllers: [CallsController, CallPermissionController],
  providers: [
    { provide: CALLS_API, useFactory: () => new KapsoCallsApi() },
    { provide: CALL_EVENTS, useExisting: CallEvents },
    ...[CallsRepo, CallsKit, CallsSettings, CallsGate, CallAccess, CallEvents, CallFlows],
    ...[
      OutboundCalls,
      InboundCalls,
      CallPermissions,
      CallReads,
      CallsSweeper,
      CallsNumberPermission,
      CallsNumberRepo,
      CallLessonsRepo,
    ],
  ],
  exports: [CALL_EVENTS],
})
export class CallsModule {}
