[CmdletBinding()]
param([switch]$Logout)

$ErrorActionPreference = 'Stop'
$api = 'https://api.ayatalbayan.com'
$auth = 'https://knxfwiimjcifwckhwbim.supabase.co/auth/v1'
$directory = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'AyatAlBayan'
$file = Join-Path $directory 'mcp.session'

if ($Logout) {
    if (Test-Path -LiteralPath $file) {
        Remove-Item -LiteralPath $file
    }
    Write-Host 'Removed the local Ayat MCP session.'
    return
}

function Get-AyatPublicKey {
    if ($env:AYAT_SUPABASE_ANON_KEY) { return $env:AYAT_SUPABASE_ANON_KEY }
    $key = gh variable get VITE_SUPABASE_ANON_KEY --env develop --repo AhmedAmiin0/ayat-albayan-platform
    if ($LASTEXITCODE -ne 0 -or -not $key) { throw 'Unavailable public key' }
    return $key.Trim()
}

function Connect-AyatAccount {
    $identifier = (Read-Host 'Ayat email, teacher username or student code').Trim()
    if (-not $identifier) { throw 'Missing account' }
    $headers = @{}
    $url = "$api/auth/login"
    $fields = @{ username = $identifier }
    if ($identifier.Contains('@')) {
        $headers.apikey = Get-AyatPublicKey
        $url = "$auth/token?grant_type=password"
        $fields = @{ email = $identifier }
    }
    $password = Read-Host 'Password' -AsSecureString
    $fields.password = [System.Net.NetworkCredential]::new('', $password).Password
    $request = @{
        Uri = $url
        Method = 'Post'
        Headers = $headers
        Body = [Text.Encoding]::UTF8.GetBytes(($fields | ConvertTo-Json -Compress))
        ContentType = 'application/json'
        MaximumRedirection = 0
        TimeoutSec = 15
    }
    $session = Invoke-RestMethod @request
    if (-not $session.access_token) { throw 'Missing session' }
    $bearer = @{ Authorization = "Bearer $($session.access_token)" }
    $me = Invoke-RestMethod -Uri "$api/auth/me" -Headers $bearer -MaximumRedirection 0 -TimeoutSec 15
    if (-not $me.id) { throw 'Unverified account' }
    # Windows DPAPI binds this file to the current user. Discard the password and refresh token.
    $encrypted = ConvertTo-SecureString $session.access_token -AsPlainText -Force | ConvertFrom-SecureString
    [void][IO.Directory]::CreateDirectory($directory)
    [IO.File]::WriteAllText($file, $encrypted)
    Write-Host "Signed in as $($me.role). Run this command again when the session expires."
}

try {
    Connect-AyatAccount
} catch {
    Write-Error 'Sign-in failed. Check your account and connection. Email login needs GitHub CLI access to the develop public key or AYAT_SUPABASE_ANON_KEY.' -ErrorAction Continue
    exit 1
}
