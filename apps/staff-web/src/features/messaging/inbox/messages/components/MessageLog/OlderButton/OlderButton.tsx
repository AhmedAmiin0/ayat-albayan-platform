import { Button, t } from '@ab/web-kit';
import type { OlderProps } from './OlderButton.types';

export function OlderButton({ hasMore, loading, onOlder }: OlderProps) {
  if (!hasMore) return null;
  return (
    <div className="mb-3 flex justify-center">
      <Button size="sm" variant="ghost" disabled={loading} onClick={onOlder}>
        {loading ? t.common.loading : t.inbox.loadOlder}
      </Button>
    </div>
  );
}
