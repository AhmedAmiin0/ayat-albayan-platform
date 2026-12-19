export interface McpTokenProps {
  token: string;
  copy: () => Promise<void>;
  hide: () => void;
}
