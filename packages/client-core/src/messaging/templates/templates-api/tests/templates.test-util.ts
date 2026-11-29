import { vi } from 'vitest';
import type { ApiClient } from '../../../../core/http';

export const view = {
  key: 'k',
  meta_name: 'k',
  language: 'ar',
  category: 'utility',
  header_format: null,
  body_ar: 'نص',
  footer_ar: null,
  params: [],
  buttons: [],
  status: 'pending',
  quality: null,
  meta_id: null,
  last_checked_at: null,
  last_error: null,
  submitted_at: null,
  line: 'chat',
  sales_starter: true,
};
export const clientOf = () => ({
  apiFetch: vi.fn<ApiClient['apiFetch']>(async () => [view]),
  apiSend: vi.fn<ApiClient['apiSend']>(async () => view),
});
export const input = {
  body: 'مرحبًا {{1}} بك',
  footer: null,
  params: [{ name: 'var_1', sample: 'أحمد' }],
  buttons: [],
};
