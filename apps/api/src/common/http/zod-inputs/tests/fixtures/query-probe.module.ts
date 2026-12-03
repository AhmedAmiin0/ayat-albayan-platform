import { Module } from '@nestjs/common';
import { QueryProbeController } from './query-probe';

@Module({ controllers: [QueryProbeController] })
export class QueryProbeModule {}
