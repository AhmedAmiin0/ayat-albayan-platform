[CmdletBinding()]
param([switch]$Logout, [switch]$NoBrowser)

$ErrorActionPreference = 'Stop'
$api = 'https://api.ayatalbayan.com'
$directory = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'AyatAlBayan'
$file = Join-Path $directory 'mcp.session'

if ($Logout) {
    if (Test-Path -LiteralPath $file) {
        Remove-Item -LiteralPath $file
    }
    Write-Host 'Removed the local Ayat MCP session.'
    return
}

try {
    $page = 'https://app.ayatalbayan.com/account?tab=security'
    Write-Host "Create a read-only MCP token at $page"
    if (-not $NoBrowser) { Start-Process -FilePath $page }
    $secret = Read-Host 'Paste the MCP token here' -AsSecureString
    $token = [System.Net.NetworkCredential]::new('', $secret).Password.Trim()
    if ($token -cnotmatch '^ab_mcp_[A-Za-z0-9_-]{43}$') { throw 'Invalid token' }
    $bearer = @{ Authorization = "Bearer $token" }
    $me = Invoke-RestMethod -Uri "$api/auth/me" -Headers $bearer -MaximumRedirection 0 -TimeoutSec 15
    if ($me.role -cne 'admin' -or $me.permissions -cnotcontains 'mcp.use') { throw 'Access denied' }
    $encrypted = ConvertTo-SecureString $token -AsPlainText -Force | ConvertFrom-SecureString
    [void][IO.Directory]::CreateDirectory($directory)
    [IO.File]::WriteAllText($file, $encrypted)
    Write-Host 'Connected. Revoke this token in Account > Security at any time.'
} catch {
    Write-Error 'Access denied. Use a current MCP token from an admin with mcp.use.' -ErrorAction Continue
    exit 1
}
