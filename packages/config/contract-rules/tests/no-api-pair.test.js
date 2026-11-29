import { testRule } from '../../rule-testers.js';
import { noApiPairRule } from '../index.js';

const pair = { messageId: 'pair' };

testRule({ name: 'no-api-pair', rule: noApiPairRule, lang: 'ts' }, {
  valid: [
    "import { call, publicCall } from '@ab/web-kit';",
    'call({ route: leadRoutes.list, query });',
    'const api = { read: vi.fn(), write: vi.fn() };',
    // A local mock may keep the old name; only imports and members are the client's surface.
    'const apiFetch = vi.fn(); apiFetch.mockResolvedValue([]);',
    'function answer(apiSend: Mock) { return apiSend.mock.calls; }',
    "const names = ['apiFetch', 'apiSend'];",
  ],
  invalid: [
    { code: "import { apiFetch } from '@ab/web-kit';", errors: [pair] },
    { code: "import { apiSend as send } from '@ab/mobile-kit';", errors: [pair] },
    { code: "import { publicApiFetch, publicApiSend } from '@ab/web-kit';", errors: [pair, pair] },
    { code: "export { apiFetch } from './api';", errors: [pair] },
    { code: 'client.apiFetch(path);', errors: [pair] },
    { code: "api.apiSend('POST', path, body);", errors: [pair] },
    { code: 'const api = { apiFetch: vi.fn() };', errors: [pair] },
    { code: 'const api = { apiFetch, apiSend };', errors: [pair, pair] },
    { code: 'const { apiFetch } = createApiClient(options);', errors: [pair] },
    { code: 'interface Api { apiSend: Mock }', errors: [pair] },
    { code: 'type Api = { publicApiFetch(path: string): Promise<unknown> };', errors: [pair] },
    { code: "client['apiFetch'](path);", errors: [pair] },
  ],
});
