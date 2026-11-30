import type { IntegrationSecretKey } from '@ab/catalog';
import type { useSecretIntegrationRow } from './use-secret-integration-row';
import type { IntegrationConfigItem } from '@ab/catalog';

export interface SecretIntegrationRowProps {
  item: IntegrationConfigItem;
  onNote: (message: string) => void;
}

export interface SecretActionsProps {
  row: SecretRowView;
  item: IntegrationConfigItem;
  secretKey: IntegrationSecretKey;
}

export type SecretRowView = Omit<ReturnType<typeof useSecretIntegrationRow>, 'secretKey'>;
