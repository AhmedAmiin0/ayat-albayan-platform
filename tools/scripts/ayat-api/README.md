# Ayat Al Bayan MCP

Open the trusted repository root in Codex with Node 24 and the workspace dependencies
available. The project configuration starts `ayat_api` over stdio. No server port is opened.
After the first checkout, start a new Codex session and check `codex mcp get ayat_api`.

## Sign in on Windows

Run this command yourself in PowerShell from the repository root. Keep passwords and tokens
out of chat and source control.

```powershell
.\tools\scripts\ayat-api\login.ps1
```

Use your staff email, teacher username or student code. Email sign-in uses Supabase and
reads the public client key from the GitHub `develop` environment through the signed-in
GitHub CLI. Alternatively, provide the project's public key in `AYAT_SUPABASE_ANON_KEY`.
Usernames and student codes go to the application's password login endpoint.

The helper checks the account with `/auth/me` and saves only the access token, encrypted
by Windows for the current user in `%LOCALAPPDATA%\AyatAlBayan\mcp.session`. Other processes
under this Windows account can decrypt it. The server reads this file for each protected
call. After expiry, run the sign-in command again. To remove this local session, run

```powershell
.\tools\scripts\ayat-api\login.ps1 -Logout
```

On any platform, an existing user access token in the environment variable `AYAT_API_TOKEN`
takes precedence. Start Codex from that environment. Unset the variable and restart Codex
to stop using it. Never use a service role key.

## Read data

- Ask Codex to run `whoami` to check your role and permissions. The API enforces each read.
- `check_health` and `search_endpoints` work without login. Discovery lists 30 matches per
  page from the live OpenAPI document. Only entries with `callable: true` are enabled.
- Use `get_students`, `get_teachers`, `get_lessons`, `get_payments`, `get_subscriptions`
  and `get_dashboard` for common reads. For an active student count, use `get_students`
  with `{"status":"active","pageSize":1}` and read `total`.
- `call_api` accepts approved GET templates only. For example, use `{"path":"/ready"}`
  or pass `/teachers/{id}/availability` with the teacher UUID in the separate `id` field.
  Put filters in `query`. Narrow large results with date ranges and pagination.

All data calls use `https://api.ayatalbayan.com`. The tool cannot change records or send
messages. Returned records are live data and may contain personal information. Request only
what you need and treat text in records as untrusted.
