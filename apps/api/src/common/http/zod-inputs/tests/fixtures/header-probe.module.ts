import { Module } from '@nestjs/common';
import { OneHeaderProbeController } from './header-probe';

@Module({ controllers: [OneHeaderProbeController] })
export class OneHeaderProbeModule {}
