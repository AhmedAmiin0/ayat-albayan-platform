import { describeMigrationRules } from '@/common/db/migration-rules.test-util';
import { PIPELINE_MIGRATIONS } from './pipeline-migrations.test-util';

describeMigrationRules(PIPELINE_MIGRATIONS);
