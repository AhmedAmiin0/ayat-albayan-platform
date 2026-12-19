import { Button, ButtonRow, Icon, Input, t } from '@ab/web-kit';
import type { McpTokenProps } from './McpToken.types';

export function McpToken({ token, copy, hide }: McpTokenProps) {
  const words = t.account.mcp;
  return (
    <>
      <p>{words.once}</p>
      <Input
        aria-label={words.token}
        dir="ltr"
        value={token}
        readOnly
        autoComplete="off"
        onFocus={(event) => event.currentTarget.select()}
      />
      <ButtonRow>
        <Button type="button" onClick={() => void copy()}>
          <Icon name="copy" />
          {words.copy}
        </Button>
        <Button type="button" variant="secondary" onClick={hide}>
          {words.hide}
        </Button>
      </ButtonRow>
    </>
  );
}
