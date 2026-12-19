import { execFileSync, spawnSync } from "node:child_process";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import yaml from "js-yaml";
import {
  persistDurableState,
  restoreDurableState,
} from "../src/lib/provider-monitoring/gitState.ts";
import {
  classifyChangePriority,
  extractAndFingerprintHtml,
} from "../src/lib/provider-monitoring/extract.ts";
import {
  discoverActiveProviderSources,
  loadMonitoringState,
  loadReviewQueue,
  resolveReviewItem,
  runSourceMonitoring,
} from "../src/lib/provider-monitoring/monitor.ts";
import { isSafePublicHttpUrl } from "../src/lib/provider-monitoring/urlSafety.ts";

test("URL safety blocks localhost, private IPs, internal domains, and non-HTTP protocols", () => {
  assert.equal(isSafePublicHttpUrl("https://www.doublegood.com/faq").safe, true);
  assert.equal(isSafePublicHttpUrl("http://localhost:8080/test").safe, false);
  assert.equal(isSafePublicHttpUrl("http://127.0.0.1/admin").safe, false);
  assert.equal(isSafePublicHttpUrl("http://10.0.0.5/internal").safe, false);
  assert.equal(isSafePublicHttpUrl("http://192.168.1.1/").safe, false);
  assert.equal(isSafePublicHttpUrl("http://169.254.169.254/latest/meta-data").safe, false);
  assert.equal(isSafePublicHttpUrl("file:///etc/passwd").safe, false);
  assert.equal(isSafePublicHttpUrl("https://user:pass@example.com/").safe, false);
});

test("content normalization ignores cosmetic changes and detects meaningful fundraising changes", () => {
  const baseHtml = `
    <html>
      <body>
        <nav><a href="/home">Home</a><a href="/login">Login</a></nav>
        <div class="cookie-banner">Accept all cookies 2025</div>
        <main>
          <h1>School Fundraising Program</h1>
          <p>Organizations keep 50% profit with $0 upfront cost and payouts in 2 weeks.</p>
        </main>
        <footer>Copyright 2025 Example Corp. Last updated: Jan 1, 2025</footer>
      </body>
    </html>
  `;
  const cosmeticHtml = `
    <html>
      <body>
        <nav><a href="/home">Home</a><a href="/new-menu">New Link</a></nav>
        <div class="cookie-consent-modal">Updated cookie notice 2026</div>
        <main>
          <h1>School Fundraising Program</h1>
          <p>Organizations keep   50% profit with $0 upfront cost and payouts in 2 weeks.</p>
        </main>
        <footer>Copyright 2025-2026 Example Corp. Last updated: Dec 17, 2026</footer>
      </body>
    </html>
  `;
  const meaningfulHtml = baseHtml.replace("50% profit", "40% profit");

  const r1 = extractAndFingerprintHtml(baseHtml);
  const r2 = extractAndFingerprintHtml(cosmeticHtml);
  const r3 = extractAndFingerprintHtml(meaningfulHtml);

  assert.equal(r1.kind, "extracted");
  assert.equal(r1.fingerprint, r2.fingerprint);
  assert.notEqual(r1.fingerprint, r3.fingerprint);
  assert.equal(classifyChangePriority(r1.excerpt, r3.excerpt, ["programs.0.economics"]), "P1");
});

test("extractAndFingerprintHtml detects JS-dependent shells and anti-bot challenges", () => {
  const jsShell = `<html><body><div id="root"></div><script src="/a.js"></script><script src="/b.js"></script></body></html>`;
  assert.equal(extractAndFingerprintHtml(jsShell).kind, "js-dependent");

  const captcha = `<html><body><h1>Attention Required! | Cloudflare</h1><div class="cf-browser-verification">Checking your browser</div></body></html>`;
  assert.equal(extractAndFingerprintHtml(captcha).kind, "challenge-blocked");
});

test("discoverActiveProviderSources deduplicates URLs across active providers", () => {
  const discovered = discoverActiveProviderSources(path.resolve("src/content/providers"));
  assert.equal(discovered.activeProvidersCount, 104);
  assert.equal(discovered.activeProgramsCount, 144);
  const uniqueUrls = new Set(discovered.sources.map((s) => s.url));
  assert.equal(uniqueUrls.size, discovered.sources.length);
  assert.ok(discovered.sources.length >= 300);
});

test("monitoring handles baseline, 304 unchanged, meaningful change, 404, PDF, timeout, deduplication, and resolution", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "frd-monitor-test-"));
  const providersDir = path.join(tmpDir, "providers");
  const monitoringDir = path.join(tmpDir, "monitoring");
  fs.mkdirSync(providersDir, { recursive: true });

  // Copy 2 real provider YAMLs into temp dir so schema/structure are 100% authentic
  const doubleGoodYaml = fs.readFileSync(path.resolve("src/content/providers/double-good.yaml"), "utf8");
  const snapRaiseYaml = fs.readFileSync(path.resolve("src/content/providers/snap-raise.yaml"), "utf8");
  fs.writeFileSync(path.join(providersDir, "double-good.yaml"), doubleGoodYaml, "utf8");
  fs.writeFileSync(path.join(providersDir, "snap-raise.yaml"), snapRaiseYaml, "utf8");

  let phase = 1;
  const mockFetch = async (url) => {
    if (url.endsWith("/robots.txt")) {
      return new Response("User-agent: *\nAllow: /\n", { status: 200 });
    }
    if (url.includes("doublegood.com/clubs-activities")) {
      const body =
        phase === 1
          ? "<main><p>Double Good offers 50% profit on virtual popcorn fundraisers nationwide.</p></main>"
          : "<main><p>Double Good offers 45% profit on virtual popcorn fundraisers nationwide.</p></main>";
      return new Response(body, {
        status: 200,
        headers: { "content-type": "text/html", etag: `"dg-${phase}"` },
      });
    }
    if (url.includes("doublegood.com/terms-and-conditions")) {
      return new Response(null, { status: phase === 1 ? 200 : 304, headers: { "content-type": "text/html" } });
    }
    if (url.includes("snapraise.com")) {
      if (phase === 1) return new Response("Not Found", { status: 404 });
      throw new Error("ETIMEDOUT");
    }
    return new Response("OK", { status: 200, headers: { "content-type": "application/pdf" } });
  };

  // Run 1: Initial baseline + 404 broken source
  const run1 = await runSourceMonitoring({
    providersDir,
    monitoringDir,
    fetchImpl: mockFetch,
    domainDelayMs: 0,
    backoffMs: 1,
    maxRetries: 1,
    now: () => new Date("2026-12-17T12:00:00Z"),
  });

  assert.equal(run1.firstRun, true);
  assert.equal(run1.activeProvidersCovered, 2);
  assert.equal(run1.countsByClassification["baseline-established"], 2);
  assert.equal(run1.countsByClassification["broken-source"], 3);
  assert.equal(run1.outstandingReviewItems, 5);
  assert.equal(run1.countsByPriority.P1, 3);

  // Verify provider YAML was NOT modified
  assert.equal(fs.readFileSync(path.join(providersDir, "double-good.yaml"), "utf8"), doubleGoodYaml);

  // Run 2: Meaningful change on Double Good + timeout on Snap! Raise
  phase = 2;
  const run2 = await runSourceMonitoring({
    providersDir,
    monitoringDir,
    fetchImpl: mockFetch,
    domainDelayMs: 0,
    backoffMs: 1,
    maxRetries: 1,
    now: () => new Date("2026-12-24T12:00:00Z"),
  });

  assert.equal(run2.firstRun, false);
  assert.equal(run2.countsByClassification["potential-content-change"], 1);
  assert.equal(run2.countsByClassification["temporarily-inaccessible"], 3);
  assert.equal(run2.countsByClassification.unchanged, 1);
  // Prior 404 review item remains open + new P1 content change + repeated failure P2
  assert.ok(run2.outstandingReviewItems >= 2);

  // Manual resolution
  const queuePath = path.join(monitoringDir, "manual-review-queue.json");
  const queue = loadReviewQueue(queuePath, "2026-12-24T13:00:00Z");
  const resolved = resolveReviewItem(queue, "double-good", "Verified", "2026-12-24T13:00:00Z");
  assert.equal(resolved, 3);

  // Corrupted state recovery
  fs.writeFileSync(path.join(monitoringDir, "source-monitor-state.json"), "{corrupted", "utf8");
  const recoveredFromBak = loadMonitoringState(path.join(monitoringDir, "source-monitor-state.json"), "2026-12-24T13:00:00Z");
  assert.equal(recoveredFromBak.recoveredFromCorruption, true);
  assert.equal(recoveredFromBak.recoveredFromBackup, true);
  assert.equal(recoveredFromBak.baselineStatus, "recovered-from-backup");
  assert.equal(recoveredFromBak.firstRun, false);
});

test("monitoring durability: cache miss with backup, unrecoverable loss, total outage preservation, and unresolved queue", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "frd-monitor-durability-"));
  const providersDir = path.join(tmpRoot, "providers");
  const monitoringDir = path.join(tmpRoot, "monitoring");
  fs.mkdirSync(providersDir, { recursive: true });
  const p1Yaml = fs.readFileSync(path.resolve("src/content/providers/double-good.yaml"), "utf8");
  const p2Yaml = fs.readFileSync(path.resolve("src/content/providers/booster.yaml"), "utf8");
  fs.writeFileSync(path.join(providersDir, "double-good.yaml"), p1Yaml, "utf8");
  fs.writeFileSync(path.join(providersDir, "booster.yaml"), p2Yaml, "utf8");

  const okFetch = async (url) => {
    if (url.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /\n", { status: 200 });
    return new Response("<html><body><main>Fundraiser 40% profit</main></body></html>", { status: 200, headers: { "content-type": "text/html" } });
  };

  // 1. Normal initial run establishes baseline + .bak.json
  const r1 = await runSourceMonitoring({ providersDir, monitoringDir, fetchImpl: okFetch, domainDelayMs: 0, backoffMs: 0, now: () => new Date("2026-12-18T12:00:00Z") });
  assert.equal(r1.firstRun, true);
  assert.equal(r1.baselineStatus, "first-run");
  assert.equal(fs.existsSync(path.join(monitoringDir, "source-monitor-state.bak.json")), true);

  // 2. Cache miss with valid backup recovery (primary deleted, backup intact)
  fs.unlinkSync(path.join(monitoringDir, "source-monitor-state.json"));
  const r2 = await runSourceMonitoring({ providersDir, monitoringDir, fetchImpl: okFetch, domainDelayMs: 0, backoffMs: 0, now: () => new Date("2026-12-19T12:00:00Z") });
  assert.equal(r2.firstRun, false);
  assert.equal(r2.baselineStatus, "recovered-from-backup");
  assert.equal(r2.countsByClassification.unchanged, 5);

  // 3. Partial source failure + unresolved review item preserved
  const partialFetch = async (url) => {
    if (url.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /\n", { status: 200 });
    if (url.includes("boosterthon.com")) return new Response("Service Unavailable", { status: 503 });
    if (url.includes("doublegood.com/clubs-activities")) {
      return new Response("<html><body><main>Fundraiser 45% profit changed</main></body></html>", { status: 200, headers: { "content-type": "text/html" } });
    }
    return new Response("<html><body><main>Fundraiser 40% profit</main></body></html>", { status: 200, headers: { "content-type": "text/html" } });
  };
  const r3 = await runSourceMonitoring({ providersDir, monitoringDir, fetchImpl: partialFetch, domainDelayMs: 0, backoffMs: 0, maxRetries: 0, now: () => new Date("2026-12-20T12:00:00Z") });
  assert.equal(r3.countsByClassification["temporarily-inaccessible"], 1);
  assert.equal(r3.countsByClassification["potential-content-change"], 1);
  assert.equal(r3.outstandingReviewItems, 1);

  // 4. Total network outage preserves backup and unresolved review items
  const outageFetch = async () => { throw new Error("ECONNREFUSED"); };
  const r4 = await runSourceMonitoring({ providersDir, monitoringDir, fetchImpl: outageFetch, domainDelayMs: 0, backoffMs: 0, maxRetries: 0, now: () => new Date("2026-12-21T12:00:00Z") });
  assert.equal(r4.countsByClassification["temporarily-inaccessible"], 5);
  assert.equal(r4.outstandingReviewItems, 2);
  const bakAfterOutage = JSON.parse(fs.readFileSync(path.join(monitoringDir, "source-monitor-state.bak.json"), "utf8"));
  assert.equal(bakAfterOutage.sources["https://www.doublegood.com/clubs-activities"].lastStatus, "potential-content-change");

  // 5. Cache miss without recoverable baseline (both primary & backup deleted while queue has open item)
  fs.unlinkSync(path.join(monitoringDir, "source-monitor-state.json"));
  fs.unlinkSync(path.join(monitoringDir, "source-monitor-state.bak.json"));
  const r5 = await runSourceMonitoring({ providersDir, monitoringDir, fetchImpl: okFetch, domainDelayMs: 0, backoffMs: 0, now: () => new Date("2026-12-22T12:00:00Z") });
  assert.equal(r5.firstRun, false);
  assert.equal(r5.baselineStatus, "unrecoverable-baseline-loss");
  assert.ok(r5.baselineRecoveryNote?.includes("no recoverable backup"));
  assert.equal(r5.outstandingReviewItems, 2);
});

test("durable Git-backed monitoring state passes all 10 cross-run and failure simulations", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "frd-git-state-sim-"));
  const remoteDir = path.join(tmpRoot, "remote.git");
  const seedRepo = path.join(tmpRoot, "seed");
  const providersDir = path.join(tmpRoot, "providers");
  fs.mkdirSync(providersDir, { recursive: true });

  const makeProvider = (slug, name, url) => `meta:
  id: prov_${slug === "alpha" ? "900001" : "900002"}
  schema_version: 2
  created_at: "2026-12-01"
  created_by: user_000001
  modified_at: "2026-12-01"
  modified_by: user_000001
  deleted: false
  deleted_at: null
  deleted_by: null
  deletion_reason: null
identity:
  name: "${name}"
  slug: "${slug}"
  legal_name: null
  aliases: []
  website: "${url}"
  fundraising_url: "${url}"
  logo: null
classification:
  methods: ["product-sales"]
  products_services: []
  organizations: ["schools"]
programs:
  - id: prog_${slug === "alpha" ? "900001" : "900002"}
    name: "${name} Program"
    slug: "${slug}-program"
    method: "product-sales"
    products_services: []
    channels: ["online"]
    online_ordering: true
    fulfillment: ["ship-to-home"]
    inventory_model: "no-inventory"
    upfront_cost: "none"
    ease_to_raise: "easy"
    summary: "Test"
    economics_mode: "program-specific"
    economics:
      status: "researched-unknown"
      arrangements: []
      notes: []
    requirements:
      status: "researched-unknown"
      legal_status: []
      age_range: null
      grade_range: null
      participation_requirements: []
      minimum_group_size: null
      minimum_order: null
      minimum_sales: null
      other_restrictions: []
      editorial_summary: null
    timing:
      status: "researched-unknown"
      notes: []
    logistics:
      status: "researched-unknown"
      notes: []
geography:
  scope: ["us-nationwide"]
  countries: ["US"]
  states: []
  regions: []
  notes: null
content:
  summary: "Test"
  how_it_works: "Test"
  best_for: []
  considerations: []
status:
  lifecycle: "active"
  first_verified_at: "2026-12-01"
  last_verified_at: "2026-12-01"
  next_review_at: null
  inactive_since: null
  inactive_reason: null
verification:
  level: "verified"
  review_status: "current"
  completeness: "standard"
  first_researched_at: "2026-12-01"
  reviewed_by: "Test"
  verified_by: "Test"
  sources:
    - id: src_${slug === "alpha" ? "900001" : "900002"}
      type: "official-website"
      url: "${url}"
      title: "${name}"
      checked_at: "2026-12-01"
      status: "current"
      supports:
        - path: "programs"
          status: "current"
          notes: null
      notes: null
provenance:
  discovered_via: ["editorial-research"]
  intake_origins: ["internal-research"]
  legacy:
    listed: false
    name: null
    url: null
commercial_research:
  affiliate_status: "unknown"
  affiliate_program_url: null
  affiliate_network: null
  commission_structure: null
  cookie_duration_days: null
  eligibility_requirements: null
  checked_at: null
  approved_destination_url: null
  internal_notes: null
affiliation:
  type: "none"
  disclosure_required: false
editorial:
  featured: false
`;
  fs.writeFileSync(path.join(providersDir, "alpha.yaml"), makeProvider("alpha", "Alpha", "https://alpha.example.com/"), "utf8");
  fs.writeFileSync(path.join(providersDir, "beta.yaml"), makeProvider("beta", "Beta", "https://beta.example.com/"), "utf8");

  const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const cloneWithLocalIdentity = (targetDir) => {
    git(tmpRoot, ["clone", remoteDir, targetDir]);
    git(targetDir, ["config", "user.name", "Test"]);
    git(targetDir, ["config", "user.email", "test@example.com"]);
  };
  git(tmpRoot, ["init", "--bare", remoteDir]);
  cloneWithLocalIdentity(seedRepo);
  fs.writeFileSync(path.join(seedRepo, "README.md"), "app repo\n", "utf8");
  git(seedRepo, ["add", "README.md"]);
  git(seedRepo, ["commit", "-m", "init main"]);
  git(seedRepo, ["push", "origin", "HEAD:main"]);

  // 5. Missing durable state without --init fails explicitly
  const runner0 = path.join(tmpRoot, "runner0");
  cloneWithLocalIdentity(runner0);
  assert.throws(
    () => restoreDurableState({
      repoDir: runner0,
      worktreeDir: path.join(runner0, ".tmp/wt"),
      monitoringDir: path.join(runner0, "reports/monitoring"),
      allowInit: false,
    }),
    /does not exist/,
  );

  // 1. Initial state creation + 2. Successful monitoring run & durable state update
  const runner1 = path.join(tmpRoot, "runner1");
  cloneWithLocalIdentity(runner1);
  const r1MonDir = path.join(runner1, "reports/monitoring");
  const initRes = restoreDurableState({
    repoDir: runner1,
    worktreeDir: path.join(runner1, ".tmp/wt"),
    monitoringDir: r1MonDir,
    allowInit: true,
  });
  assert.equal(initRes.mode, "initialized");

  let phase = "baseline";
  const fetchSim = async (url) => {
    if (url.endsWith("/robots.txt")) return new Response("User-agent: *\nAllow: /\n", { status: 200 });
    if (phase === "outage") throw new Error("Network down");
    if (phase === "partial" && url.includes("beta")) return new Response("Not Found", { status: 404 });
    const body = phase === "changed" && url.includes("alpha")
      ? "<html><title>Alpha Fundraising</title><body><main><h1>Alpha Fundraising</h1><p>Schools and nonprofits earn 55% profit with zero upfront cost and fast two-week payout schedules nationwide.</p></main></body></html>"
      : `<html><title>${url}</title><body><main><h1>Fundraising Program</h1><p>Schools and nonprofits earn 40% profit with zero upfront cost and standard four-week payout schedules.</p></main></body></html>`;
    return new Response(body, { status: 200, headers: { "content-type": "text/html" } });
  };

  await runSourceMonitoring({
    providersDir,
    monitoringDir: r1MonDir,
    fetchImpl: fetchSim,
    domainDelayMs: 0,
    now: () => new Date("2026-12-18T12:00:00Z"),
  });
  const persist1 = persistDurableState({
    repoDir: runner1,
    worktreeDir: path.join(runner1, ".tmp/wt"),
    monitoringDir: r1MonDir,
  });
  assert.equal(persist1.pushed, true);

  const branchFiles = git(tmpRoot, ["--git-dir", remoteDir, "ls-tree", "--name-only", "monitoring-state"]).split("\n");
  assert.ok(!branchFiles.includes("README.md"));
  assert.ok(branchFiles.includes("source-monitor-state.json"));
  const expectedFiles = [
    "manual-review-queue.bak.json",
    "manual-review-queue.json",
    "manual-review-queue.md",
    "source-monitor-state.bak.json",
    "source-monitor-state.json",
    "weekly-maintenance-latest.json",
    "weekly-maintenance-latest.md",
  ];
  assert.deepEqual(branchFiles, expectedFiles);
  const remoteFile = (name) => git(tmpRoot, ["--git-dir", remoteDir, "show", `monitoring-state:${name}`]);
  const originalReport = JSON.parse(remoteFile("weekly-maintenance-latest.json"));
  assert.equal(originalReport.sourcesChecked, 2);
  assert.equal(originalReport.generatedAt, "2026-12-18T12:00:00.000Z");
  assert.match(remoteFile("weekly-maintenance-latest.md"), /Sources checked this run:\*\* 2/);

  // 3. Fresh runner without cache + 4. Recovery of latest state & unresolved queue
  phase = "changed";
  const runner2 = path.join(tmpRoot, "runner2");
  cloneWithLocalIdentity(runner2);
  const r2MonDir = path.join(runner2, "reports/monitoring");
  const restore2 = restoreDurableState({
    repoDir: runner2,
    worktreeDir: path.join(runner2, ".tmp/wt"),
    monitoringDir: r2MonDir,
  });
  assert.equal(restore2.mode, "restored");
  assert.equal(restore2.sourcesCount, 2);
  assert.deepEqual(fs.readdirSync(r2MonDir).sort(), expectedFiles);
  for (const name of expectedFiles) {
    assert.equal(fs.readFileSync(path.join(r2MonDir, name), "utf8").trim(), remoteFile(name));
  }

  const r2Report = await runSourceMonitoring({
    providersDir,
    monitoringDir: r2MonDir,
    fetchImpl: fetchSim,
    domainDelayMs: 0,
    now: () => new Date("2026-12-19T12:00:00Z"),
  });
  assert.equal(r2Report.outstandingReviewItems, 1, `r2Report=${JSON.stringify(r2Report)}`);
  const persist2 = persistDurableState({ repoDir: runner2, worktreeDir: path.join(runner2, ".tmp/wt"), monitoringDir: r2MonDir });
  assert.equal(persist2.pushed, true, `persist2=${JSON.stringify(persist2)}`);

  const runner3 = path.join(tmpRoot, "runner3");
  cloneWithLocalIdentity(runner3);
  const r3MonDir = path.join(runner3, "reports/monitoring");
  const restore3 = restoreDurableState({
    repoDir: runner3,
    worktreeDir: path.join(runner3, ".tmp/wt"),
    monitoringDir: r3MonDir,
  });
  assert.equal(restore3.openQueueItems, 1);
  assert.deepEqual(fs.readdirSync(r3MonDir).sort(), expectedFiles);
  assert.equal(JSON.parse(remoteFile("weekly-maintenance-latest.json")).generatedAt, r2Report.generatedAt);
  assert.match(remoteFile("weekly-maintenance-latest.md"), /2026-12-19/);

  // 7. Partial source failure
  phase = "partial";
  const partialReport = await runSourceMonitoring({
    providersDir,
    monitoringDir: r3MonDir,
    fetchImpl: fetchSim,
    domainDelayMs: 0,
    now: () => new Date("2026-12-20T12:00:00Z"),
  });
  assert.equal(partialReport.countsByClassification["broken-source"], 1);
  persistDurableState({ repoDir: runner3, worktreeDir: path.join(runner3, ".tmp/wt"), monitoringDir: r3MonDir });

  // 8. Total monitoring outage
  phase = "outage";
  const baselineBackup = remoteFile("source-monitor-state.bak.json");
  const outageReport = await runSourceMonitoring({
    providersDir,
    monitoringDir: r3MonDir,
    fetchImpl: fetchSim,
    domainDelayMs: 0,
    now: () => new Date("2026-12-21T12:00:00Z"),
  });
  assert.ok(outageReport.outstandingReviewItems >= 2);
  persistDurableState({ repoDir: runner3, worktreeDir: path.join(runner3, ".tmp/wt"), monitoringDir: r3MonDir });

  assert.equal(remoteFile("source-monitor-state.bak.json"), baselineBackup);
  assert.deepEqual(git(tmpRoot, ["--git-dir", remoteDir, "ls-tree", "--name-only", "monitoring-state"]).split("\n"), expectedFiles);

  // 9. Interrupted state update
  const remoteBeforeFailure = git(tmpRoot, ["--git-dir", remoteDir, "rev-parse", "monitoring-state"]);
  const persistR3 = () => persistDurableState({
    repoDir: runner3, worktreeDir: path.join(runner3, ".tmp/wt"), monitoringDir: r3MonDir,
  });
  const reportPath = path.join(r3MonDir, "weekly-maintenance-latest.json");
  fs.writeFileSync(reportPath, "{}", "utf8");
  assert.throws(persistR3, /missing or corrupt/);
  fs.unlinkSync(reportPath);
  assert.throws(persistR3, /missing required files/);
  fs.writeFileSync(reportPath, remoteFile("weekly-maintenance-latest.json"), "utf8");
  fs.writeFileSync(path.join(r3MonDir, "source-monitor-state.json"), "{broken", "utf8");
  assert.throws(persistR3, /repair the primary/);
  fs.writeFileSync(path.join(r3MonDir, "source-monitor-state.bak.json"), "{broken", "utf8");
  assert.throws(
    () => persistDurableState({ repoDir: runner3, worktreeDir: path.join(runner3, ".tmp/wt"), monitoringDir: r3MonDir }),
    /missing or corrupt/,
  );

  assert.equal(git(tmpRoot, ["--git-dir", remoteDir, "rev-parse", "monitoring-state"]), remoteBeforeFailure);

  // 10. Concurrent / conflicting state updates
  const runnerA = path.join(tmpRoot, "runnerA");
  const runnerB = path.join(tmpRoot, "runnerB");
  cloneWithLocalIdentity(runnerA);
  cloneWithLocalIdentity(runnerB);
  const monA = path.join(runnerA, "reports/monitoring");
  const monB = path.join(runnerB, "reports/monitoring");
  restoreDurableState({ repoDir: runnerA, worktreeDir: path.join(runnerA, ".tmp/wt"), monitoringDir: monA });
  restoreDurableState({ repoDir: runnerB, worktreeDir: path.join(runnerB, ".tmp/wt"), monitoringDir: monB });

  phase = "baseline";
  await runSourceMonitoring({ providersDir, monitoringDir: monA, fetchImpl: fetchSim, domainDelayMs: 0, now: () => new Date("2026-12-22T12:00:00Z") });
  await runSourceMonitoring({ providersDir, monitoringDir: monB, fetchImpl: fetchSim, domainDelayMs: 0, now: () => new Date("2026-12-22T13:00:00Z") });
  const queuePathA = path.join(monA, "manual-review-queue.json");
  const queueA = loadReviewQueue(queuePathA, "2026-12-22T12:30:00Z");
  const itemToResolve = queueA.items.find((item) => item.resolutionStatus === "open");
  assert.ok(itemToResolve);
  assert.equal(resolveReviewItem(queueA, itemToResolve.id, "Verified during concurrent monitoring", "2026-12-22T12:30:00Z"), 1);
  fs.writeFileSync(queuePathA, JSON.stringify(queueA), "utf8");

  const pushA = persistDurableState({ repoDir: runnerA, worktreeDir: path.join(runnerA, ".tmp/wt"), monitoringDir: monA });
  const pushB = persistDurableState({ repoDir: runnerB, worktreeDir: path.join(runnerB, ".tmp/wt"), monitoringDir: monB });
  assert.equal(pushA.pushed, true);
  assert.equal(pushB.pushed, true);
  assert.equal(pushB.reconciledConcurrentUpdate, true);
  for (const queueName of ["manual-review-queue.json", "manual-review-queue.bak.json"]) {
    const mergedItem = JSON.parse(remoteFile(queueName)).items.find((item) => item.id === itemToResolve.id);
    assert.equal(mergedItem.resolutionStatus, "resolved");
    assert.equal(mergedItem.resolutionNote, "Verified during concurrent monitoring");
  }
  assert.equal(JSON.parse(remoteFile("weekly-maintenance-latest.json")).generatedAt, "2026-12-22T13:00:00.000Z");

  // 6. Corrupt durable state (primary corrupt -> backup; both corrupt -> explicit fail)
  const runnerCorrupt = path.join(tmpRoot, "runnerCorrupt");
  cloneWithLocalIdentity(runnerCorrupt);
  const wtCorrupt = path.join(runnerCorrupt, ".tmp/wt");
  restoreDurableState({ repoDir: runnerCorrupt, worktreeDir: wtCorrupt, monitoringDir: path.join(runnerCorrupt, "reports/monitoring") });
  fs.writeFileSync(path.join(wtCorrupt, "source-monitor-state.json"), "{corrupt", "utf8");
  git(wtCorrupt, ["add", "source-monitor-state.json"]);
  git(wtCorrupt, ["commit", "-m", "corrupt primary"]);
  git(wtCorrupt, ["push", "origin", "HEAD:refs/heads/monitoring-state"]);

  const runnerBackupOk = path.join(tmpRoot, "runnerBackupOk");
  cloneWithLocalIdentity(runnerBackupOk);
  const backupRestore = restoreDurableState({
    repoDir: runnerBackupOk,
    worktreeDir: path.join(runnerBackupOk, ".tmp/wt"),
    monitoringDir: path.join(runnerBackupOk, "reports/monitoring"),
  });
  assert.equal(backupRestore.mode, "restored-from-backup");

  fs.writeFileSync(path.join(wtCorrupt, "source-monitor-state.bak.json"), "{corrupt", "utf8");
  git(wtCorrupt, ["add", "source-monitor-state.bak.json"]);
  git(wtCorrupt, ["commit", "-m", "corrupt backup too"]);
  git(wtCorrupt, ["push", "origin", "HEAD:refs/heads/monitoring-state"]);

  const runnerBothCorrupt = path.join(tmpRoot, "runnerBothCorrupt");
  cloneWithLocalIdentity(runnerBothCorrupt);
  assert.throws(
    () => restoreDurableState({
      repoDir: runnerBothCorrupt,
      worktreeDir: path.join(runnerBothCorrupt, ".tmp/wt"),
      monitoringDir: path.join(runnerBothCorrupt, "reports/monitoring"),
    }),
    /missing or corrupt/,
  );

  const workflow = fs.readFileSync(".github/workflows/provider-source-monitoring.yml", "utf8");
  assert.match(workflow, /contents:\s*write/);
  assert.match(workflow, /sync-monitoring-state\.ts restore/);
  assert.match(workflow, /sync-monitoring-state\.ts persist/);
  assert.doesNotMatch(workflow, /actions\/cache/);
  assert.doesNotMatch(workflow, /^\s*push:/m);

  fs.rmSync(tmpRoot, { recursive: true, force: true });
});

test("workflow validates dispatch limits before checkout, monitor, or persistence", () => {
  const workflow = yaml.load(fs.readFileSync(".github/workflows/provider-source-monitoring.yml", "utf8"));
  const job = workflow.jobs.monitor;
  const [validation] = job.steps;
  const monitoring = job.steps.find((step) => step.name === "Run provider source monitor");
  assert.equal(validation.name, "Validate monitoring limit");
  assert.equal(validation.shell, "bash");
  assert.equal(job.env.MONITORING_LIMIT, "$" + "{{ inputs.limit }}");
  assert.equal(workflow.on.workflow_dispatch.inputs.limit.default, "");
  assert.ok(workflow.on.schedule.length > 0);
  assert.deepEqual(workflow.permissions, { contents: "write" });
  assert.ok(job.steps.every((step) => !step.run?.includes("$" + "{{")));

  const run = (limit) => {
    const env = { ...process.env };
    delete env.MONITORING_LIMIT;
    if (limit !== undefined) env.MONITORING_LIMIT = limit;
    return spawnSync("bash", ["-e", "-c", [
      'npm() { printf "arg:%s\\n" "$@"; }',
      validation.run,
      monitoring.run,
      'printf "step:persist\\n"',
    ].join("\n")], { env, encoding: "utf8" });
  };

  for (const limit of [undefined, ""]) {
    const result = run(limit);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, "arg:run\narg:providers:monitor\nstep:persist\n");
  }
  for (const limit of ["5", "1000"]) {
    const result = run(limit);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, `arg:run\narg:providers:monitor\narg:--\narg:--limit\narg:${limit}\nstep:persist\n`);
  }
  for (const limit of ["word", "5;", "5&", "-1", "0", "5.0", "1e2", " 5", "05", "1001", "999999999999"]) {
    const result = run(limit);
    assert.equal(result.status, 1, limit);
    assert.equal(result.stdout, "", limit);
    assert.match(result.stderr, /Monitoring limit must be blank/);
  }
});
