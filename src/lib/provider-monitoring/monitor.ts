import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import type { CanonicalProvider } from "../../data/providerSchema.ts";
import { classifyChangePriority, extractAndFingerprintHtml } from "./extract.ts";
import type {
  BaselineStatus,
  DiscoveredSource,
  ManualReviewItem,
  ManualReviewQueueFile,
  MonitoringClassification,
  MonitoringStateFile,
  PersistedSourceState,
  ReviewPriority,
  WeeklyMaintenanceReport,
} from "./types.ts";
import { WEEKLY_REPORT_JSON, WEEKLY_REPORT_MARKDOWN } from "./reportFiles.ts";
import { isSafePublicHttpUrl } from "./urlSafety.ts";

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface MonitorOptions {
  providersDir?: string;
  monitoringDir?: string;
  fetchImpl?: FetchLike;
  concurrency?: number;
  domainDelayMs?: number;
  timeoutMs?: number;
  maxRetries?: number;
  backoffMs?: number;
  limit?: number;
  dryRun?: boolean;
  now?: () => Date;
  respectRobots?: boolean;
}

const USER_AGENT = "FundraisingDirectorySourceMonitor/1.0 (+https://fundraisingdirectory.net/how-we-research/)";
const MAX_REDIRECTS = 5;

export function discoverActiveProviderSources(providersDir: string): {
  activeProvidersCount: number;
  activeProgramsCount: number;
  sources: DiscoveredSource[];
  providersLackingMonitorableSources: Array<{ slug: string; name: string }>;
} {
  const files = fs.readdirSync(providersDir).filter((f) => f.endsWith(".yaml")).sort();
  const byUrl = new Map<string, DiscoveredSource>();
  const lacking: Array<{ slug: string; name: string }> = [];
  let activeProvidersCount = 0;
  let activeProgramsCount = 0;

  for (const file of files) {
    const provider = yaml.load(fs.readFileSync(path.join(providersDir, file), "utf8")) as CanonicalProvider;
    if (provider.meta.deleted || provider.status.lifecycle !== "active") continue;

    activeProvidersCount++;
    activeProgramsCount += provider.programs.length;

    let monitorableForProvider = 0;
    const programNames = provider.programs.map((p) => p.name);

    for (const src of provider.verification.sources) {
      const safety = isSafePublicHttpUrl(src.url);
      if (!safety.safe) continue;
      monitorableForProvider++;

      const existing = byUrl.get(src.url) ?? { url: src.url, refs: [] };
      existing.refs.push({
        providerSlug: provider.identity.slug,
        providerName: provider.identity.name,
        programNames,
        sourceId: src.id,
        sourceType: src.type,
        checkedAt: src.checked_at,
        lastVerifiedAt: provider.status.last_verified_at,
        supportedPaths: src.supports.map((s) => s.path),
      });
      byUrl.set(src.url, existing);
    }

    if (monitorableForProvider === 0) {
      lacking.push({ slug: provider.identity.slug, name: provider.identity.name });
    }
  }

  return {
    activeProvidersCount,
    activeProgramsCount,
    sources: [...byUrl.values()].sort((a, b) => a.url.localeCompare(b.url)),
    providersLackingMonitorableSources: lacking,
  };
}

function writeFileAtomic(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp.${process.pid}`;
  fs.writeFileSync(tmpPath, content, "utf8");
  fs.renameSync(tmpPath, filePath);
}

function tryParseStateFile(filePath: string): MonitoringStateFile | null {
  if (!fs.existsSync(filePath)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as MonitoringStateFile;
    if (parsed && parsed.schemaVersion === 1 && parsed.sources && typeof parsed.sources === "object") {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

function tryParseQueueFile(filePath: string): ManualReviewQueueFile | null {
  if (!fs.existsSync(filePath)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as ManualReviewQueueFile;
    if (parsed && parsed.schemaVersion === 1 && Array.isArray(parsed.items)) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadMonitoringState(
  statePath: string,
  nowIso: string,
  options: { priorQueueItemsCount?: number } = {},
): {
  state: MonitoringStateFile;
  firstRun: boolean;
  recoveredFromCorruption: boolean;
  recoveredFromBackup: boolean;
  baselineStatus: BaselineStatus;
  baselineRecoveryNote: string | null;
} {
  const primaryExists = fs.existsSync(statePath);
  const primary = tryParseStateFile(statePath);
  if (primary) {
    const isInitialEmpty = primary.lastRunAt === null && Object.keys(primary.sources).length === 0;
    return {
      state: primary,
      firstRun: isInitialEmpty,
      recoveredFromCorruption: false,
      recoveredFromBackup: false,
      baselineStatus: isInitialEmpty ? "first-run" : "ok",
      baselineRecoveryNote: null,
    };
  }

  const backupPath = statePath.replace(/\.json$/, ".bak.json");
  const backup = backupPath !== statePath ? tryParseStateFile(backupPath) : null;
  if (backup && Object.keys(backup.sources).length > 0) {
    return {
      state: backup,
      firstRun: false,
      recoveredFromCorruption: primaryExists,
      recoveredFromBackup: true,
      baselineStatus: "recovered-from-backup",
      baselineRecoveryNote: primaryExists
        ? "Primary monitoring state was corrupted; recovered baseline from durable backup."
        : "Primary monitoring state was missing; recovered baseline from durable backup.",
    };
  }

  const hadPriorHistory = primaryExists || (options.priorQueueItemsCount ?? 0) > 0;
  if (hadPriorHistory) {
    return {
      state: { schemaVersion: 1, initializedAt: nowIso, lastRunAt: null, sources: {} },
      firstRun: false,
      recoveredFromCorruption: primaryExists,
      recoveredFromBackup: false,
      baselineStatus: "unrecoverable-baseline-loss",
      baselineRecoveryNote:
        "Historical monitoring baseline was missing or corrupted with no recoverable backup; re-establishing baseline.",
    };
  }

  return {
    state: { schemaVersion: 1, initializedAt: nowIso, lastRunAt: null, sources: {} },
    firstRun: true,
    recoveredFromCorruption: false,
    recoveredFromBackup: false,
    baselineStatus: "first-run",
    baselineRecoveryNote: null,
  };
}

export function loadReviewQueue(queuePath: string, nowIso: string): ManualReviewQueueFile {
  const primary = tryParseQueueFile(queuePath);
  if (primary) return primary;
  const backupPath = queuePath.replace(/\.json$/, ".bak.json");
  const backup = backupPath !== queuePath ? tryParseQueueFile(backupPath) : null;
  if (backup) return backup;
  return { schemaVersion: 1, updatedAt: nowIso, items: [] };
}

function acquireLock(lockPath: string): void {
  if (fs.existsSync(lockPath)) {
    const ageMs = Date.now() - fs.statSync(lockPath).mtimeMs;
    if (ageMs < 30 * 60 * 1000) {
      throw new Error(`Monitoring lock exists at ${lockPath}; another run may be active.`);
    }
    fs.unlinkSync(lockPath);
  }
  fs.mkdirSync(path.dirname(lockPath), { recursive: true });
  fs.writeFileSync(lockPath, `${process.pid}:${new Date().toISOString()}\n`, "utf8");
}

function releaseLock(lockPath: string): void {
  if (fs.existsSync(lockPath)) fs.unlinkSync(lockPath);
}

function parseRobotsDisallow(robotsTxt: string): string[] {
  const lines = robotsTxt.split(/\r?\n/);
  const disallows: string[] = [];
  let inStar = false;
  for (const raw of lines) {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) continue;
    const [key, ...rest] = line.split(":");
    const val = rest.join(":").trim();
    if (/^user-agent$/i.test(key.trim())) {
      inStar = val === "*";
    } else if (inStar && /^disallow$/i.test(key.trim()) && val) {
      disallows.push(val);
    }
  }
  return disallows;
}

async function isAllowedByRobots(
  url: string,
  fetchImpl: FetchLike,
  robotsCache: Map<string, string[]>,
  timeoutMs: number,
): Promise<boolean> {
  const parsed = new URL(url);
  const origin = parsed.origin;
  let disallows = robotsCache.get(origin);
  if (!disallows) {
    try {
      const res = await fetchImpl(`${origin}/robots.txt`, {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(Math.min(timeoutMs, 4000)),
      });
      disallows = res.ok ? parseRobotsDisallow(await res.text()) : [];
    } catch {
      disallows = [];
    }
    robotsCache.set(origin, disallows);
  }
  const reqPath = `${parsed.pathname}${parsed.search}`;
  return !disallows.some((rule) => rule === "/" || (rule.length > 1 && reqPath.startsWith(rule)));
}

async function fetchWithSafetyAndRetries(
  url: string,
  prevState: PersistedSourceState | undefined,
  fetchImpl: FetchLike,
  options: { timeoutMs: number; maxRetries: number; backoffMs: number },
): Promise<{
  response?: Response;
  finalUrl: string;
  redirected: boolean;
  errorMessage?: string;
}> {
  let lastError = "Unknown fetch error";
  for (let attempt = 0; attempt <= options.maxRetries; attempt++) {
    let currentUrl = url;
    let redirected = false;

    try {
      let response: Response | undefined;
      for (let hops = 0; hops <= MAX_REDIRECTS; hops++) {
        const safety = isSafePublicHttpUrl(currentUrl);
        if (!safety.safe) {
          return { finalUrl: currentUrl, redirected, errorMessage: safety.reason ?? "Unsafe URL" };
        }

        const headers: Record<string, string> = {
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8",
        };
        if (hops === 0 && prevState?.etag) headers["If-None-Match"] = prevState.etag;
        if (hops === 0 && prevState?.lastModified) headers["If-Modified-Since"] = prevState.lastModified;

        response = await fetchImpl(currentUrl, {
          method: "GET",
          headers,
          redirect: "manual",
          signal: AbortSignal.timeout(options.timeoutMs),
        });

        if (response.status >= 300 && response.status < 400) {
          const location = response.headers.get("location");
          if (!location) break;
          const nextUrl = new URL(location, currentUrl).toString();
          const nextSafety = isSafePublicHttpUrl(nextUrl);
          if (!nextSafety.safe) {
            return {
              finalUrl: nextUrl,
              redirected: true,
              errorMessage: `Unsafe redirect destination: ${nextSafety.reason}`,
            };
          }
          currentUrl = nextUrl;
          redirected = currentUrl !== url;
          continue;
        }
        break;
      }

      if (response && (response.status === 429 || response.status >= 500) && attempt < options.maxRetries) {
        await new Promise((r) => setTimeout(r, options.backoffMs * 2 ** attempt));
        continue;
      }

      return { response, finalUrl: currentUrl, redirected };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      if (attempt < options.maxRetries) {
        await new Promise((r) => setTimeout(r, options.backoffMs * 2 ** attempt));
        continue;
      }
    }
  }
  return { finalUrl: url, redirected: false, errorMessage: lastError };
}

export async function checkSingleSource(
  source: DiscoveredSource,
  prevState: PersistedSourceState | undefined,
  fetchImpl: FetchLike,
  robotsCache: Map<string, string[]>,
  options: { timeoutMs: number; maxRetries: number; backoffMs: number; respectRobots: boolean },
  nowIso: string,
): Promise<{ nextState: PersistedSourceState; reviewReason?: string; priority?: ReviewPriority }> {
  if (options.respectRobots) {
    const allowed = await isAllowedByRobots(source.url, fetchImpl, robotsCache, options.timeoutMs);
    if (!allowed) {
      return {
        nextState: {
          url: source.url,
          fingerprint: prevState?.fingerprint ?? null,
          etag: prevState?.etag ?? null,
          lastModified: prevState?.lastModified ?? null,
          lastCheckedAt: nowIso,
          lastSuccessAt: prevState?.lastSuccessAt ?? null,
          lastChangedAt: prevState?.lastChangedAt ?? null,
          lastStatus: "manual-review-required",
          httpStatus: null,
          finalUrl: prevState?.finalUrl ?? null,
          consecutiveFailures: (prevState?.consecutiveFailures ?? 0) + 1,
          excerpt: "Blocked by robots.txt policy",
        },
        reviewReason: "Blocked by site robots.txt; verify manually.",
        priority: "P2",
      };
    }
  }

  const fetched = await fetchWithSafetyAndRetries(source.url, prevState, fetchImpl, options);
  if (!fetched.response) {
    const failures = (prevState?.consecutiveFailures ?? 0) + 1;
    return {
      nextState: {
        url: source.url,
        fingerprint: prevState?.fingerprint ?? null,
        etag: prevState?.etag ?? null,
        lastModified: prevState?.lastModified ?? null,
        lastCheckedAt: nowIso,
        lastSuccessAt: prevState?.lastSuccessAt ?? null,
        lastChangedAt: prevState?.lastChangedAt ?? null,
        lastStatus: "temporarily-inaccessible",
        httpStatus: null,
        finalUrl: fetched.finalUrl,
        consecutiveFailures: failures,
        excerpt: fetched.errorMessage ?? "Network error or timeout",
      },
      reviewReason: failures >= 2 ? `Repeated access failure (${failures}x): ${fetched.errorMessage}` : undefined,
      priority: failures >= 2 ? "P2" : undefined,
    };
  }

  const res = fetched.response;
  const etag = res.headers.get("etag") ?? prevState?.etag ?? null;
  const lastModified = res.headers.get("last-modified") ?? prevState?.lastModified ?? null;

  if (res.status === 304) {
    return {
      nextState: {
        url: source.url,
        fingerprint: prevState?.fingerprint ?? null,
        etag,
        lastModified,
        lastCheckedAt: nowIso,
        lastSuccessAt: nowIso,
        lastChangedAt: prevState?.lastChangedAt ?? null,
        lastStatus: "unchanged",
        httpStatus: 304,
        finalUrl: fetched.finalUrl,
        consecutiveFailures: 0,
        excerpt: prevState?.excerpt ?? null,
      },
    };
  }

  if (res.status === 404 || res.status === 410) {
    const supportsCritical = source.refs.some((r) =>
      r.supportedPaths.some((p) => /economics|requirements|payout|program/i.test(p)),
    );
    return {
      nextState: {
        url: source.url,
        fingerprint: prevState?.fingerprint ?? null,
        etag,
        lastModified,
        lastCheckedAt: nowIso,
        lastSuccessAt: prevState?.lastSuccessAt ?? null,
        lastChangedAt: prevState?.lastChangedAt ?? null,
        lastStatus: "broken-source",
        httpStatus: res.status,
        finalUrl: fetched.finalUrl,
        consecutiveFailures: (prevState?.consecutiveFailures ?? 0) + 1,
        excerpt: `HTTP ${res.status}`,
      },
      reviewReason: `Broken official source (HTTP ${res.status})`,
      priority: supportsCritical ? "P1" : "P2",
    };
  }

  if (res.status === 401 || res.status === 403 || res.status === 429 || res.status >= 500) {
    const isTemp = res.status >= 500 || res.status === 429;
    const failures = (prevState?.consecutiveFailures ?? 0) + 1;
    const status: MonitoringClassification = isTemp ? "temporarily-inaccessible" : "manual-review-required";
    return {
      nextState: {
        url: source.url,
        fingerprint: prevState?.fingerprint ?? null,
        etag,
        lastModified,
        lastCheckedAt: nowIso,
        lastSuccessAt: prevState?.lastSuccessAt ?? null,
        lastChangedAt: prevState?.lastChangedAt ?? null,
        lastStatus: status,
        httpStatus: res.status,
        finalUrl: fetched.finalUrl,
        consecutiveFailures: failures,
        excerpt: `HTTP ${res.status}`,
      },
      reviewReason:
        status === "manual-review-required" || failures >= 2
          ? `Access restricted or failing (HTTP ${res.status})`
          : undefined,
      priority: "P2",
    };
  }

  const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
  if (contentType && !contentType.includes("text/html") && !contentType.includes("text/plain") && !contentType.includes("application/xhtml")) {
    const isNewUnsupported = !prevState;
    return {
      nextState: {
        url: source.url,
        fingerprint: null,
        etag,
        lastModified,
        lastCheckedAt: nowIso,
        lastSuccessAt: nowIso,
        lastChangedAt: prevState?.lastChangedAt ?? null,
        lastStatus: "unsupported-content-format",
        httpStatus: res.status,
        finalUrl: fetched.finalUrl,
        consecutiveFailures: 0,
        excerpt: `Unsupported content-type: ${contentType.split(";")[0]}`,
      },
      reviewReason: isNewUnsupported ? `Unsupported content format (${contentType.split(";")[0]}) requires manual check` : undefined,
      priority: isNewUnsupported ? "P2" : undefined,
    };
  }

  const html = await res.text();
  const extracted = extractAndFingerprintHtml(html);

  if (extracted.kind === "challenge-blocked" || extracted.kind === "js-dependent") {
    return {
      nextState: {
        url: source.url,
        fingerprint: prevState?.fingerprint ?? null,
        etag,
        lastModified,
        lastCheckedAt: nowIso,
        lastSuccessAt: prevState?.lastSuccessAt ?? null,
        lastChangedAt: prevState?.lastChangedAt ?? null,
        lastStatus: "manual-review-required",
        httpStatus: res.status,
        finalUrl: fetched.finalUrl,
        consecutiveFailures: 0,
        excerpt: extracted.excerpt,
      },
      reviewReason: extracted.excerpt ?? "Manual review required",
      priority: "P2",
    };
  }

  // Initial baseline establishment
  if (!prevState || !prevState.fingerprint) {
    return {
      nextState: {
        url: source.url,
        fingerprint: extracted.fingerprint,
        etag,
        lastModified,
        lastCheckedAt: nowIso,
        lastSuccessAt: nowIso,
        lastChangedAt: null,
        lastStatus: fetched.redirected ? "redirected" : "baseline-established",
        httpStatus: res.status,
        finalUrl: fetched.finalUrl,
        consecutiveFailures: 0,
        excerpt: extracted.excerpt,
      },
      reviewReason: fetched.redirected ? `Source redirected to ${fetched.finalUrl}` : undefined,
      priority: fetched.redirected ? "P2" : undefined,
    };
  }

  if (prevState.fingerprint !== extracted.fingerprint) {
    const allPaths = source.refs.flatMap((r) => r.supportedPaths);
    const priority = classifyChangePriority(prevState.excerpt, extracted.excerpt, allPaths);
    return {
      nextState: {
        url: source.url,
        fingerprint: extracted.fingerprint,
        etag,
        lastModified,
        lastCheckedAt: nowIso,
        lastSuccessAt: nowIso,
        lastChangedAt: nowIso,
        lastStatus: "potential-content-change",
        httpStatus: res.status,
        finalUrl: fetched.finalUrl,
        consecutiveFailures: 0,
        excerpt: extracted.excerpt,
      },
      reviewReason: "Potential content change detected on official source",
      priority,
    };
  }

  if (fetched.redirected && fetched.finalUrl !== prevState.finalUrl) {
    return {
      nextState: {
        url: source.url,
        fingerprint: extracted.fingerprint,
        etag,
        lastModified,
        lastCheckedAt: nowIso,
        lastSuccessAt: nowIso,
        lastChangedAt: prevState.lastChangedAt,
        lastStatus: "redirected",
        httpStatus: res.status,
        finalUrl: fetched.finalUrl,
        consecutiveFailures: 0,
        excerpt: extracted.excerpt,
      },
      reviewReason: `Source redirect destination changed to ${fetched.finalUrl}`,
      priority: "P2",
    };
  }

  return {
    nextState: {
      url: source.url,
      fingerprint: extracted.fingerprint,
      etag,
      lastModified,
      lastCheckedAt: nowIso,
      lastSuccessAt: nowIso,
      lastChangedAt: prevState.lastChangedAt,
      lastStatus: "unchanged",
      httpStatus: res.status,
      finalUrl: fetched.finalUrl,
      consecutiveFailures: 0,
      excerpt: extracted.excerpt,
    },
  };
}

function makeReviewId(url: string, classification: MonitoringClassification): string {
  return `rev_${crypto.createHash("sha1").update(`${url}::${classification}`).digest("hex").slice(0, 10)}`;
}

export function resolveReviewItem(
  queue: ManualReviewQueueFile,
  target: string,
  note: string | null,
  nowIso: string,
): number {
  let count = 0;
  for (const item of queue.items) {
    if (
      item.resolutionStatus === "open" &&
      (item.id === target || item.sourceUrl === target || item.providerSlug === target)
    ) {
      item.resolutionStatus = "resolved";
      item.resolvedAt = nowIso;
      item.resolutionNote = note ?? "Manually verified and resolved";
      count++;
    }
  }
  queue.updatedAt = nowIso;
  return count;
}

export async function runSourceMonitoring(options: MonitorOptions = {}): Promise<WeeklyMaintenanceReport> {
  const startMs = Date.now();
  const nowDate = (options.now ?? (() => new Date()))();
  const nowIso = nowDate.toISOString();
  const today = nowIso.slice(0, 10);

  const providersDir = path.resolve(options.providersDir ?? "src/content/providers");
  const monitoringDir = path.resolve(options.monitoringDir ?? "reports/monitoring");
  const statePath = path.join(monitoringDir, "source-monitor-state.json");
  const queuePath = path.join(monitoringDir, "manual-review-queue.json");
  const lockPath = path.join(monitoringDir, ".source-monitor.lock");

  const fetchImpl = options.fetchImpl ?? (globalThis.fetch as FetchLike);
  const concurrency = Math.max(1, options.concurrency ?? 4);
  const domainDelayMs = Math.max(0, options.domainDelayMs ?? 800);
  const timeoutMs = options.timeoutMs ?? 10000;
  const maxRetries = options.maxRetries ?? 2;
  const backoffMs = options.backoffMs ?? 300;
  const respectRobots = options.respectRobots ?? true;

  if (!options.dryRun) {
    acquireLock(lockPath);
  }

  try {
    const discovered = discoverActiveProviderSources(providersDir);
    if (discovered.sources.length === 0) {
      throw new Error("No monitorable provider sources discovered; aborting to preserve monitoring baseline.");
    }
    const allSources = options.limit ? discovered.sources.slice(0, options.limit) : discovered.sources;

    const queue = loadReviewQueue(queuePath, nowIso);
    const { state, firstRun, baselineStatus, baselineRecoveryNote } = loadMonitoringState(statePath, nowIso, {
      priorQueueItemsCount: queue.items.length,
    });
    const robotsCache = new Map<string, string[]>();
    const domainLastFetch = new Map<string, number>();

    const counts: Record<MonitoringClassification, number> = {
      "baseline-established": 0,
      unchanged: 0,
      "potential-content-change": 0,
      redirected: 0,
      "temporarily-inaccessible": 0,
      "broken-source": 0,
      "manual-review-required": 0,
      "unsupported-content-format": 0,
    };

    let newlyDetectedReviewItems = 0;

    // Group by hostname to enforce per-domain rate limiting while running up to `concurrency` domains in parallel
    const domainQueues = new Map<string, DiscoveredSource[]>();
    for (const src of allSources) {
      const host = new URL(src.url).hostname;
      const list = domainQueues.get(host) ?? [];
      list.push(src);
      domainQueues.set(host, list);
    }

    const domainEntries = [...domainQueues.entries()];
    let domainIdx = 0;

    async function worker(): Promise<void> {
      while (domainIdx < domainEntries.length) {
        const currentIdx = domainIdx++;
        const [host, sources] = domainEntries[currentIdx];

        for (const src of sources) {
          const prevFetch = domainLastFetch.get(host) ?? 0;
          const wait = domainDelayMs - (Date.now() - prevFetch);
          if (wait > 0) await new Promise((r) => setTimeout(r, wait));
          domainLastFetch.set(host, Date.now());

          const prevState = state.sources[src.url];
          const result = await checkSingleSource(
            src,
            prevState,
            fetchImpl,
            robotsCache,
            { timeoutMs, maxRetries, backoffMs, respectRobots },
            nowIso,
          );

          state.sources[src.url] = result.nextState;
          counts[result.nextState.lastStatus]++;

          if (result.reviewReason && result.priority) {
            const reviewId = makeReviewId(src.url, result.nextState.lastStatus);
            const existingOpen = queue.items.find(
              (item) => item.id === reviewId && item.resolutionStatus === "open",
            );
            const primaryRef = src.refs[0];
            if (existingOpen) {
              existingOpen.mostRecentDetectedAt = today;
              existingOpen.currentObservation = result.nextState.excerpt ?? result.reviewReason;
              existingOpen.lastSuccessfulCheckAt = result.nextState.lastSuccessAt;
            } else {
              newlyDetectedReviewItems++;
              const item: ManualReviewItem = {
                id: reviewId,
                providerSlug: primaryRef.providerSlug,
                providerName: primaryRef.providerName,
                programNames: [...new Set(src.refs.flatMap((r) => r.programNames))],
                sourceUrl: src.url,
                affectedAttributes: [...new Set(src.refs.flatMap((r) => r.supportedPaths))],
                reason: result.reviewReason,
                classification: result.nextState.lastStatus,
                previousObservation: prevState?.excerpt ?? null,
                currentObservation: result.nextState.excerpt ?? result.reviewReason,
                lastSuccessfulCheckAt: result.nextState.lastSuccessAt,
                lastFactualVerificationAt: primaryRef.lastVerifiedAt,
                recommendedAction:
                  result.nextState.lastStatus === "broken-source"
                    ? "Verify replacement official URL and update provider YAML."
                    : "Review official source page and confirm whether canonical provider facts changed.",
                priority: result.priority,
                firstDetectedAt: today,
                mostRecentDetectedAt: today,
                resolutionStatus: "open",
              };
              queue.items.push(item);
            }
          }
        }
      }
    }

    await Promise.all(Array.from({ length: Math.min(concurrency, domainEntries.length || 1) }, () => worker()));

    const totalTransientFailures = counts["temporarily-inaccessible"];
    const totalOutage = !firstRun && allSources.length > 0 && totalTransientFailures === allSources.length;

    // Remove state entries for URLs no longer in active inventory (only on full healthy runs)
    if (!options.limit && !totalOutage) {
      const activeUrlSet = new Set(allSources.map((s) => s.url));
      for (const url of Object.keys(state.sources)) {
        if (!activeUrlSet.has(url)) {
          delete state.sources[url];
        }
      }
    }

    state.lastRunAt = nowIso;
    queue.updatedAt = nowIso;

    const openItems = queue.items.filter((i) => i.resolutionStatus === "open");
    const resolvedItems = queue.items.filter((i) => i.resolutionStatus === "resolved");
    const countsByPriority: Record<ReviewPriority, number> = {
      P1: openItems.filter((i) => i.priority === "P1").length,
      P2: openItems.filter((i) => i.priority === "P2").length,
      P3: openItems.filter((i) => i.priority === "P3").length,
    };

    const report: WeeklyMaintenanceReport = {
      generatedAt: nowIso,
      durationMs: Date.now() - startMs,
      firstRun,
      baselineStatus,
      baselineRecoveryNote,
      activeProvidersCovered: discovered.activeProvidersCount,
      fundraisingProgramsCovered: discovered.activeProgramsCount,
      uniqueSourceUrlsDiscovered: discovered.sources.length,
      sourcesChecked: allSources.length,
      countsByClassification: counts,
      outstandingReviewItems: openItems.length,
      newlyDetectedReviewItems,
      resolvedReviewItems: resolvedItems.length,
      countsByPriority,
      providersLackingMonitorableSources: discovered.providersLackingMonitorableSources,
      recommendedActions: [
        ...(baselineRecoveryNote ? [baselineRecoveryNote] : []),
        ...(totalOutage ? ["All checked sources were temporarily inaccessible; preserved prior baseline backup."] : []),
        countsByPriority.P1 > 0
          ? `Review ${countsByPriority.P1} P1 item(s) affecting financial terms, eligibility, or broken critical sources.`
          : "No P1 source exceptions requiring immediate review.",
        countsByPriority.P2 > 0
          ? `Schedule ${countsByPriority.P2} P2 item(s) (redirects, access restrictions, or unsupported formats) in weekly maintenance.`
          : "No P2 operational exceptions.",
      ],
    };

    if (!options.dryRun) {
      const stateJson = `${JSON.stringify(state, null, 2)}\n`;
      const queueJson = `${JSON.stringify(queue, null, 2)}\n`;
      writeFileAtomic(statePath, stateJson);
      writeFileAtomic(queuePath, queueJson);
      if (!totalOutage && Object.keys(state.sources).length > 0) {
        writeFileAtomic(statePath.replace(/\.json$/, ".bak.json"), stateJson);
        writeFileAtomic(queuePath.replace(/\.json$/, ".bak.json"), queueJson);
      }
      writeFileAtomic(
        path.join(monitoringDir, WEEKLY_REPORT_JSON),
        `${JSON.stringify(report, null, 2)}\n`,
      );

      const mdReport = [
        `# Weekly Provider Source Maintenance Report — ${today}`,
        "",
        `- **Generated:** ${report.generatedAt} (${report.durationMs}ms)`,
        `- **Run type:** ${report.firstRun ? "Initial baseline run" : "Subsequent monitoring run"}`,
        `- **Baseline status:** ${report.baselineStatus}${report.baselineRecoveryNote ? ` (${report.baselineRecoveryNote})` : ""}`,
        `- **Active providers covered:** ${report.activeProvidersCovered} (${report.fundraisingProgramsCovered} programs)`,
        `- **Unique monitorable source URLs discovered:** ${report.uniqueSourceUrlsDiscovered}`,
        `- **Sources checked this run:** ${report.sourcesChecked}`,
        "",
        "## Source Check Outcomes",
        "",
        "| Classification | Count |",
        "|---|---:|",
        ...Object.entries(report.countsByClassification).map(([k, v]) => `| \`${k}\` | ${v} |`),
        "",
        "## Manual Review Queue Summary",
        "",
        `- **Outstanding open items:** ${report.outstandingReviewItems} (P1: ${countsByPriority.P1}, P2: ${countsByPriority.P2}, P3: ${countsByPriority.P3})`,
        `- **Newly detected this run:** ${report.newlyDetectedReviewItems}`,
        `- **Resolved items (historical):** ${report.resolvedReviewItems}`,
        `- **Providers lacking monitorable sources:** ${report.providersLackingMonitorableSources.length}`,
        "",
        "## Recommended Actions",
        "",
        ...report.recommendedActions.map((a) => `- ${a}`),
        "",
      ].join("\n");

      writeFileAtomic(path.join(monitoringDir, WEEKLY_REPORT_MARKDOWN), `${mdReport}\n`);

      const queueMd = [
        `# Prioritized Manual Review Queue — ${today}`,
        "",
        `- **Open items:** ${openItems.length} (P1: ${countsByPriority.P1}, P2: ${countsByPriority.P2}, P3: ${countsByPriority.P3})`,
        "",
        "| Priority | Provider | Classification | Reason | Source URL | First Detected |",
        "|---|---|---|---|---|---|",
        ...openItems
          .sort((a, b) => a.priority.localeCompare(b.priority) || a.providerName.localeCompare(b.providerName))
          .slice(0, 60)
          .map(
            (i) =>
              `| ${i.priority} | \`${i.providerSlug}\` | \`${i.classification}\` | ${i.reason.replace(/\|/g, "/")} | ${i.sourceUrl} | ${i.firstDetectedAt} |`,
          ),
        "",
      ].join("\n");

      fs.writeFileSync(path.join(monitoringDir, "manual-review-queue.md"), `${queueMd}\n`, "utf8");
    }

    return report;
  } finally {
    if (!options.dryRun) {
      releaseLock(lockPath);
    }
  }
}
