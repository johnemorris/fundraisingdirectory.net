# Provider Source Monitoring & Maintenance Guide

**Script:** `npm run providers:monitor` ([scripts/monitor-provider-sources.ts](file:///Users/mojo/repos/projects/fundraisingdirectory.net/scripts/monitor-provider-sources.ts))  
**Workflow:** [.github/workflows/provider-source-monitoring.yml](file:///Users/mojo/repos/projects/fundraisingdirectory.net/.github/workflows/provider-source-monitoring.yml)  
**Cost:** `$0/month` (runs on standard GitHub Actions `ubuntu-latest` + `actions/cache`; no paid AI APIs or external services).

---

## 1. Running Monitoring Manually

```bash
# Full inventory check (all active providers' unique public HTTP/HTTPS sources)
npm run providers:monitor

# Dry run (no state/report writes) or bounded sample
npm run providers:monitor -- --dry-run --limit 10
```

## 2. Scheduled Execution

- Runs automatically every **Monday at 12:00 UTC** (`7:00 AM EST` / `8:00 AM EDT`; GitHub Actions cron uses UTC year-round, so summer runs occur at 8:00 AM EDT).
- Supports manual triggering via **Actions → Provider Source Monitoring → Run workflow**.
- Uses `permissions: { contents: read }` and `concurrency: provider-source-monitoring` — it never commits to `main` and never triggers Cloudflare production deployments.

## 3. State & Reports Storage

- **Persistent State:** `reports/monitoring/source-monitor-state.json` (stored in Git and persisted across GitHub Actions runs via `actions/cache` + 90-day artifacts). Stores normalized SHA-256 fingerprints, `ETag`/`Last-Modified`, check timestamps, and a 360-character excerpt (never full-page HTML).
- **Review Queue:** `reports/monitoring/manual-review-queue.json` and `reports/monitoring/manual-review-queue.md`.
- **Weekly Maintenance Report:** `reports/monitoring/weekly-maintenance-latest.json` and `reports/monitoring/weekly-maintenance-latest.md`.

## 4. Reviewing, Verifying, and Resolving Findings

1. Inspect `reports/monitoring/weekly-maintenance-latest.md` and `reports/monitoring/manual-review-queue.md` (prioritized `P1` → `P2` → `P3`).
2. For each open item, open the official `sourceUrl` and verify whether canonical facts in `src/content/providers/<slug>.yaml` changed.
3. If facts changed, update the provider YAML, update `status.last_verified_at` and `verification.sources[].checked_at` to today's date, and validate with `npm test && npm run build`.
4. Mark the review item resolved (and preserve the updated monitoring baseline):
   ```bash
   npm run providers:monitor -- --resolve <review_id_or_url_or_slug> --note "Verified no fee change"
   ```
   Unresolved items remain `"open"` across subsequent runs until explicitly resolved.

## 5. Inaccessible Sources, New Providers, and Outreach Integration

- **Inaccessible / Bot-Protected Sources:** `403`/`429`/CAPTCHA/JS-only pages are classified as `manual-review-required` without bypassing protections. Repeated `5xx`/timeouts (`2+`) escalate to `P2`.
- **New Providers:** Any active provider added to `src/content/providers/*.yaml` with public HTTP/HTTPS `verification.sources` is automatically discovered on the next run; no manual URL list is needed.
- **Outreach Cadence:** Monitoring findings that reveal newly undisclosed or changed terms feed into the `5–10` providers/week outreach cadence tracked in [provider-outreach-2026-12-17.md](file:///Users/mojo/repos/projects/fundraisingdirectory.net/reports/provider-outreach-2026-12-17.md) (outreach remains manual and owner-authorized).

## 6. Recovery & Pausing

- **Corrupted/Missing State:** On the `monitoring-state` branch, if `source-monitor-state.json` is corrupt, `sync-monitoring-state.ts restore` automatically falls back to `source-monitor-state.bak.json`. If both primary and backup are missing or corrupt, or if `origin/monitoring-state` is missing without `--init`, the workflow **fails explicitly** rather than silently overwriting durable history with a stale committed baseline.
- **Pause/Disable:** Disable the workflow in GitHub Actions UI (**Actions → Provider Source Monitoring → Disable workflow**) or remove the `schedule:` trigger.

## Durable Cross-Run State (`monitoring-state` Branch)

Cross-run persistence uses a dedicated orphan Git branch (`monitoring-state`) managed via an isolated Git worktree (`.tmp/monitoring-state-worktree`) by `scripts/sync-monitoring-state.ts` and `src/lib/provider-monitoring/gitState.ts`.

- **No cache dependency:** GitHub Actions cache is no longer used for state persistence.
- **Deployment-trigger protection:** `monitoring-state` is an orphan branch containing only monitoring JSON/Markdown files (no application code, no `package.json`, no `astro.config.*`). Commits include `[skip ci]`, and `provider-source-monitoring.yml` triggers only on `schedule` and `workflow_dispatch` (never `push`). Configure Cloudflare Pages branch build exclusions to exclude `monitoring-state` from preview builds.
- **Concurrency & history safety:** Pushes never use `--force`. Non-fast-forward updates trigger a fetch, per-URL timestamp merge + review-queue reconciliation, and fast-forward commit on top of `origin/monitoring-state`.

### Production Initialization & Activation Procedure

Do **not** initialize `origin/monitoring-state` until authorized for production:

1. From an authorized clean checkout of `main` (with the verified baseline in `reports/monitoring/`):
   ```bash
   node scripts/sync-monitoring-state.ts restore --init
   node scripts/sync-monitoring-state.ts persist
   ```
2. Verify `origin/monitoring-state` exists on GitHub and contains only the 7 monitoring files (`source-monitor-state.json`, `source-monitor-state.bak.json`, `manual-review-queue.json`, `manual-review-queue.bak.json`, `manual-review-queue.md`, `weekly-maintenance-report.json`, `weekly-maintenance-report.md`).
3. Confirm Cloudflare Pages does not build or deploy `monitoring-state` (set branch exclusion / production branch = `main`).
4. Trigger `Provider Source Monitoring` via `workflow_dispatch` (e.g. `limit: 5`) and confirm `Restore durable monitoring state` and `Persist updated monitoring state` succeed without `--init`.
