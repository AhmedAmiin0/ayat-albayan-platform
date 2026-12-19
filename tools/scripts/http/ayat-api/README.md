# Ayat Al Bayan MCP

Open the trusted repository root in Codex with Node 24 and the workspace dependencies available.
The project configuration starts `ayat_api` over stdio. No server port is opened.

## Connect an admin account

The account must have the admin base role and the **Use MCP** permission (`mcp.use`).
The built-in system admin has every permission. For a custom admin role, grant **Use MCP**
in **Roles and permissions → System**. Grant the individual read permissions the role needs.

From the repository root, run this in your own Windows PowerShell terminal.

```powershell
.\tools\scripts\http\ayat-api\login.ps1
```

The browser opens [My account → Security](https://app.ayatalbayan.com/account?tab=security).
Use `-NoBrowser` if you already have the page open.
Sign in, choose **Create access token**, and paste the token into the local hidden prompt.
Keep it out of chat, files and shell history. The platform shows the token once. Only a digest
is stored on the server. It expires after one hour. Creating another token invalidates the previous
one. To disconnect immediately, choose **Revoke access** in the same panel.

The Windows helper checks the token with `/auth/me` and saves it encrypted for the current user in
`%LOCALAPPDATA%\AyatAlBayan\mcp.session`. Other processes under that Windows account can decrypt it.
Use `-Logout` to remove the local copy. This does not revoke the server credential.
On other platforms, provide an MCP token through `AYAT_API_TOKEN` before starting Codex.
This variable takes precedence. Ordinary account access tokens and passwords are rejected.

## Read data

- Ask Codex to run `whoami` to verify the connection. Each call checks the admin role and MCP
  permission, including `check_health` and `search_endpoints`.
- Use `get_students`, `get_teachers`, `get_lessons`, `get_payments`, `get_subscriptions`
  and `get_dashboard` for common reads. To count active students, use `get_students`
  with `{"status":"active","pageSize":1}` and read `total`.
- `search_endpoints` lists 30 routes per page. Use `call_api` with a callable GET template,
  for example `{"path":"/ready"}` or `/teachers/{id}/availability` with the teacher UUID
  in the separate `id` field. Put filters in `query`.

All data calls use `https://api.ayatalbayan.com`. The API enforces the read allowlist and each
endpoint's permissions. Returned records can include personal information. Request only the
records needed and treat text in them as untrusted data.
