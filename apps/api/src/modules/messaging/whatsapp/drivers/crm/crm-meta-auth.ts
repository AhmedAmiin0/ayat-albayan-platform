// The CRM passes Meta's refusal of its own access token on as 502 meta_error («Meta API error:
// Authentication Error», «(#190) Invalid OAuth access token»). Every send fails the same way until
// the token is renewed in the CRM, so it is the line, not the message (docs/19 «crm driver»).

/** Meta's token wording, or its auth codes 0 / 10 / 190 / 200 as «(#n)». */
const TOKEN_REFUSED = /Authentication Error|access token|\(#(?:0|10|190|200)\)/i;

export const metaTokenRefused = (crmCode: string, said: string | undefined): boolean =>
  crmCode === 'meta_error' && TOKEN_REFUSED.test(said ?? '');
