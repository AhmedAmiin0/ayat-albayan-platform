import { Module, type DynamicModule } from '@nestjs/common';
import { INFRA } from './infra';
import { MessagingPlaceholders } from './messaging-placeholders.module';
import type { Feature } from './test-root.types';

@Module({})
class FeatureTestRoot {}

/**
 * A test root with the global infrastructure and only the given feature modules: a test file then
 * imports its own module graph instead of the whole app, where most of the api suite's time went.
 */
export function featureRoot(...features: readonly Feature[]): DynamicModule {
  return { module: FeatureTestRoot, imports: [...INFRA, MessagingPlaceholders, ...features] };
}
