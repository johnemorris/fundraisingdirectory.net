import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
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
  assert.equal(discovered.activeProvidersCount, 105);
  assert.equal(discovered.activeProgramsCount, 145);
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
  assert.equal(run1.countsByClassification["broken-source"], 1);
  assert.equal(run1.outstandingReviewItems, 1);
  assert.equal(run1.countsByPriority.P1, 1);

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
  assert.equal(run2.countsByClassification["temporarily-inaccessible"], 1);
  assert.equal(run2.countsByClassification.unchanged, 1);
  // Prior 404 review item remains open + new P1 content change + repeated failure P2
  assert.ok(run2.outstandingReviewItems >= 2);

  // Manual resolution
  const queuePath = path.join(monitoringDir, "manual-review-queue.json");
  const queue = loadReviewQueue(queuePath, "2026-12-24T13:00:00Z");
  const resolved = resolveReviewItem(queue, "double-good", "Verified", "2026-12-24T13:00:00Z");
  assert.equal(resolved, 1);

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
  assert.equal(r2.countsByClassification.unchanged, 3);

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
  assert.equal(r4.countsByClassification["temporarily-inaccessible"], 3);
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
