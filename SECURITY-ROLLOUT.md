# Windows rollout checklist

## Before restarting

- Check that at least one administrator has an active account in `users` with the admin role and `manage_users`. The legacy `admins` fallback was removed because its IDs are independent. Migrate legacy-only accounts before rollout. No schema change is required for existing RBAC accounts.
- Use Node 24 LTS for the same test runner and dependency support as this review. Use npm with the checked-in lockfile. The PostCSS override is intentional. Recheck it when upgrading Next.js.
- Serve the app over HTTPS. Set `APP_URL` to the public HTTPS origin and preserve the public Host header at Nginx. Production cookies require HTTPS. Keep the application on its own hostname where possible. Avoid other apps using the same token cookie.
- Rotate `JWT_SECRET` to an independent high-entropy value in the Windows service environment. Do not store it in Git or public build configuration. Users must sign in again. Browser authentication uses the token cookie. Check for integrations relying on bearer headers before rollout.
- Confirm SMTP supports implicit TLS or STARTTLS. A missing HTTPS application URL or mail failure triggers manual handoff of a temporary password through the administrator UI. Use an approved secure channel. A successful SMTP submission does not guarantee inbox delivery.
- Confirm that transfer operators have both issue viewing and transfer management, and that full key access is appropriate for software managers. The recipient lookup uses the latest issue by ID for the selected employee code. Reconcile conflicting employee records first.

## Local verification and deployment

Build in a separate release directory to avoid changing files used by a running process. Keep the previous release for rollback. The existing layout fetches Google Fonts at build time.

```powershell
npm ci
npm test
npm run build
```

Only switch the existing service to the release and restart after those checks pass. Port 5000 and the start command are unchanged. Confirm login, first password change, deactivation, account creation, transfer, assignment, report and PDF permissions, and pagination with staging accounts first. A rollback to the previous authentication code needs a fresh signing secret.

## Traffic and infrastructure

The app applies per-minute quotas per account or normalized login address. Login allows 12 attempts, password change 6, administrative reset 10, creation 15, reports 10 and PDFs 20. Excess requests return 429. Windows expire after one minute and counters reset on restart. These are per-process controls, with no shared blocklist.

Leave `TRUST_NGINX_IP` unset until direct access to the Node port is blocked and Nginx replaces X-Real-IP with a verified client IP. Only trust real-IP headers from explicitly configured upstream proxies. With `TRUST_NGINX_IP=true`, valid IPs have an additional limit of five times each account quota. Missing or invalid headers disable that layer. Account limits still apply.

`deploy/nginx.example.conf` is a starting point with these settings. Configure separate Nginx request and connection zones for this virtual host. Start in dry-run mode and measure office NAT and VPN peaks before enforcement. Set appropriate body limits and timeouts, preserve proxy settings, and exclude authenticated data from shared caching. Use expiring edge blocks with an unblock process for repeated abuse. Review 429s and shared-host resource usage. Volumetric protection belongs upstream of the network link.

Full-list selectors and reports can still consume substantial memory. Monitor query time, pool saturation and export concurrency. Require protected database transport and least-privilege service accounts. Retain redacted security logs outside the application database. Logout clears the local cookie. Reset the password before reactivating a disabled account if old sessions must stay invalid.
