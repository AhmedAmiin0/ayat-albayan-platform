import { Module } from '@nestjs/common';
import { NeedsGlobals } from './needs-globals';

@Module({ providers: [NeedsGlobals] })
export class ProbeModule {}
