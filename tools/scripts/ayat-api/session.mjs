import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const read = `
  $ErrorActionPreference = 'Stop'
  $file = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'AyatAlBayan/mcp.session'
  if (Test-Path -LiteralPath $file) {
    $token = ConvertTo-SecureString (Get-Content -Raw -LiteralPath $file).Trim()
    [System.Net.NetworkCredential]::new('', $token).Password
  }
`;

export async function accessToken() {
  const override = process.env.AYAT_API_TOKEN?.trim();
  if (override) return override;
  if (process.platform !== 'win32') return '';
  const { stdout } = await run(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-Command', read],
    { windowsHide: true, timeout: 8000, maxBuffer: 32_768 },
  );
  return stdout.trim();
}
