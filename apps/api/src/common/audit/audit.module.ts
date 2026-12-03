import { Global, Module } from '@nestjs/common';
import { AuditRepo } from './audit.repo';
import { AuditService } from './audit.service';

@Global()
@Module({ providers: [AuditService, AuditRepo], exports: [AuditService] })
export class AuditModule {}
