import { describeMigrationRules } from '@/common/db/migration-rules.test-util';
import { CONTACT_MIGRATIONS } from './contact-migrations.test-util';

describeMigrationRules(CONTACT_MIGRATIONS);
