import { Button } from '@ab/web-kit';

export const menuItem = (key: string, label: string, onClick: () => void) => (
  <Button key={key} type="button" size="sm" variant="ghost" onClick={onClick}>
    {label}
  </Button>
);
