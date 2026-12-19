import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { WEEKLY_REPORT_JSON, WEEKLY_REPORT_MARKDOWN } from "./reportFiles.ts";
import type { ManualReviewItem, ManualReviewQueueFile, MonitoringStateFile, WeeklyMaintenanceReport } from "./types.ts";

export const MONITORING_STATE_FILES = [
  "source-monitor-state.json",
  "source-monitor-state.bak.json",
  "manual-review-queue.json",
  "manual-review-queue.bak.json",
  "manual-review-queue.md",
  WEEKLY_REPORT_JSON,
  WEEKLY_REPORT_MARKDOWN,
] as const;

export interface DurableStateOptions {
  repoDir: string;
  worktreeDir: string;
  monitoringDir: string;
  branch?: string;
  remote?: string;
  allowInit?: boolean;
  seedDir?: string;
  maxPushRetries?: number;
  gitAuthorName?: string;
  gitAuthorEmail?: string;
}

export interface RestoreResult {
  mode: "restored" | "restored-from-backup" | "initialized";
  branch: string;
  sourcesCount: number;
  openQueueItems: number;
}

export interface PersistResult {
  committed: boolean;
  pushed: boolean;
  reconciledConcurrentUpdate: boolean;
  branch: string;
  commitSha: string | null;
}

function runGit(cwd: string, args: string[]): string {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function tryGit(cwd: string, args: string[]): { ok: boolean; stdout: string; stderr: string } {
  try {
    const stdout = execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
    return { ok: true, stdout, stderr: "" };
  } catch (err) {
    const e = err as { stdout?: Buffer | string; stderr?: Buffer | string; message?: string };
    return {
      ok: false,
      stdout: String(e.stdout ?? "").trim(),
      stderr: String(e.stderr ?? e.message ?? "").trim(),
    };
  }
}

export function isValidStateObject(value: unknown): value is MonitoringStateFile {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<MonitoringStateFile>;
  return v.schemaVersion === 1 && Boolean(v.sources) && typeof v.sources === "object" && !Array.isArray(v.sources);
}

export function isValidQueueObject(value: unknown): value is ManualReviewQueueFile {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<ManualReviewQueueFile>;
  return v.schemaVersion === 1 && Array.isArray(v.items);
}

function readJsonValidated<T>(filePath: string, guard: (v: unknown) => v is T): T | null {
  if (!fs.existsSync(filePath)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as unknown;
    return guard(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function cleanupWorktree(repoDir: string, worktreeDir: string): void {
  tryGit(repoDir, ["worktree", "remove", "--force", worktreeDir]);
  fs.rmSync(worktreeDir, { recursive: true, force: true });
}

function remoteBranchExists(repoDir: string, remote: string, branch: string): boolean {
  const res = tryGit(repoDir, ["ls-remote", "--heads", remote, branch]);
  return res.ok && res.stdout.length > 0;
}

function copyMonitoringFiles(fromDir: string, toDir: string): void {
  fs.mkdirSync(toDir, { recursive: true });
  for (const name of MONITORING_STATE_FILES) {
    const src = path.join(fromDir, name);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(toDir, name));
    }
  }
}

function validateDirectoryState(dir: string): {
  state: MonitoringStateFile;
  queue: ManualReviewQueueFile;
  usedBackup: boolean;
} {
  let usedBackup = false;
  let state = readJsonValidated(path.join(dir, "source-monitor-state.json"), isValidStateObject);
  if (!state) {
    state = readJsonValidated(path.join(dir, "source-monitor-state.bak.json"), isValidStateObject);
    if (state) usedBackup = true;
  }
  if (!state) {
    throw new Error(
      `Durable monitoring state in ${dir} is missing or corrupt (both primary and backup failed validation).`,
    );
  }

  let queue = readJsonValidated(path.join(dir, "manual-review-queue.json"), isValidQueueObject);
  if (!queue) {
    queue = readJsonValidated(path.join(dir, "manual-review-queue.bak.json"), isValidQueueObject);
    if (queue) usedBackup = true;
  }
  if (!queue) {
    throw new Error(
      `Durable manual-review queue in ${dir} is missing or corrupt (both primary and backup failed validation).`,
    );
  }

  return { state, queue, usedBackup };
}

function isWeeklyReport(value: unknown): value is WeeklyMaintenanceReport {
  const report = value as Partial<WeeklyMaintenanceReport> | null;
  return Boolean(
    report &&
    typeof report.generatedAt === "string" &&
    Number.isFinite(Date.parse(report.generatedAt)) &&
    Number.isSafeInteger(report.sourcesChecked) &&
    typeof report.sourcesChecked === "number" &&
    report.sourcesChecked >= 0
  );
}

function validatePersistenceOutput(dir: string): ReturnType<typeof validateDirectoryState> {
  const validated = validateDirectoryState(dir);
  if (validated.usedBackup) {
    throw new Error("Monitoring output is missing or corrupt: repair the primary state and queue before persisting.");
  }

  const missing = MONITORING_STATE_FILES.filter((name) => !fs.existsSync(path.join(dir, name)));
  if (missing.length > 0) {
    throw new Error(`Monitoring output is missing required files: ${missing.join(", ")}.`);
  }
  if (
    !readJsonValidated(path.join(dir, "source-monitor-state.bak.json"), isValidStateObject) ||
    !readJsonValidated(path.join(dir, "manual-review-queue.bak.json"), isValidQueueObject) ||
    !readJsonValidated(path.join(dir, WEEKLY_REPORT_JSON), isWeeklyReport) ||
    !fs.readFileSync(path.join(dir, WEEKLY_REPORT_MARKDOWN), "utf8").trim() ||
    !fs.readFileSync(path.join(dir, "manual-review-queue.md"), "utf8").trim()
  ) {
    throw new Error("Monitoring output is missing or corrupt: repair the backups or reports before persisting.");
  }
  return validated;
}

export function mergeMonitoringStates(
  remoteState: MonitoringStateFile,
  localState: MonitoringStateFile,
): MonitoringStateFile {
  const mergedSources = { ...remoteState.sources };
  for (const [url, localEntry] of Object.entries(localState.sources)) {
    const remoteEntry = mergedSources[url];
    if (!remoteEntry) {
      mergedSources[url] = localEntry;
      continue;
    }
    const remoteTime = remoteEntry.lastCheckedAt ? Date.parse(remoteEntry.lastCheckedAt) : 0;
    const localTime = localEntry.lastCheckedAt ? Date.parse(localEntry.lastCheckedAt) : 0;
    if (localTime >= remoteTime) {
      mergedSources[url] = localEntry;
    }
  }

  const remoteRun = remoteState.lastRunAt ? Date.parse(remoteState.lastRunAt) : 0;
  const localRun = localState.lastRunAt ? Date.parse(localState.lastRunAt) : 0;
  return {
    schemaVersion: 1,
    lastRunAt: localRun >= remoteRun ? localState.lastRunAt : remoteState.lastRunAt,
    sources: mergedSources,
  };
}

export function mergeReviewQueues(
  remoteQueue: ManualReviewQueueFile,
  localQueue: ManualReviewQueueFile,
): ManualReviewQueueFile {
  const byId = new Map<string, ManualReviewItem>();
  for (const item of remoteQueue.items) {
    byId.set(item.id, item);
  }
  for (const item of localQueue.items) {
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
      continue;
    }
    // Preserve resolved status if either side resolved it more recently; never drop open items silently.
    const existingTime = Date.parse(existing.resolvedAt ?? existing.mostRecentDetectedAt);
    const incomingTime = Date.parse(item.resolvedAt ?? item.mostRecentDetectedAt);
    if (incomingTime >= existingTime) {
      byId.set(item.id, item);
    }
  }
  const items = [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
  const remoteUpdated = Date.parse(remoteQueue.updatedAt);
  const localUpdated = Date.parse(localQueue.updatedAt);
  return {
    schemaVersion: 1,
    updatedAt: localUpdated >= remoteUpdated ? localQueue.updatedAt : remoteQueue.updatedAt,
    items,
  };
}

export function restoreDurableState(options: DurableStateOptions): RestoreResult {
  const branch = options.branch ?? "monitoring-state";
  const remote = options.remote ?? "origin";
  const exists = remoteBranchExists(options.repoDir, remote, branch);

  cleanupWorktree(options.repoDir, options.worktreeDir);
  fs.mkdirSync(path.dirname(options.worktreeDir), { recursive: true });

  if (!exists) {
    if (!options.allowInit) {
      throw new Error(
        `Durable monitoring branch "${remote}/${branch}" does not exist. Refusing silent fallback to committed baseline; run explicit initialization first.`,
      );
    }

    runGit(options.repoDir, ["worktree", "add", "--orphan", "-b", branch, options.worktreeDir]);
    const nowIso = new Date().toISOString();
    if (options.seedDir && fs.existsSync(path.join(options.seedDir, "source-monitor-state.json"))) {
      copyMonitoringFiles(options.seedDir, options.worktreeDir);
    } else {
      const emptyState: MonitoringStateFile = { schemaVersion: 1, lastRunAt: null, sources: {} };
      const emptyQueue: ManualReviewQueueFile = { schemaVersion: 1, updatedAt: nowIso, items: [] };
      fs.writeFileSync(
        path.join(options.worktreeDir, "source-monitor-state.json"),
        `${JSON.stringify(emptyState, null, 2)}\n`,
        "utf8",
      );
      fs.writeFileSync(
        path.join(options.worktreeDir, "manual-review-queue.json"),
        `${JSON.stringify(emptyQueue, null, 2)}\n`,
        "utf8",
      );
    }

    const validated = validateDirectoryState(options.worktreeDir);
    copyMonitoringFiles(options.worktreeDir, options.monitoringDir);
    return {
      mode: "initialized",
      branch,
      sourcesCount: Object.keys(validated.state.sources).length,
      openQueueItems: validated.queue.items.filter((i) => i.resolutionStatus === "open").length,
    };
  }

  runGit(options.repoDir, ["fetch", remote, `${branch}:refs/remotes/${remote}/${branch}`]);
  runGit(options.repoDir, ["worktree", "add", "--detach", options.worktreeDir, `refs/remotes/${remote}/${branch}`]);

  const validated = validateDirectoryState(options.worktreeDir);
  if (validated.usedBackup) {
    fs.writeFileSync(
      path.join(options.worktreeDir, "source-monitor-state.json"),
      `${JSON.stringify(validated.state, null, 2)}\n`,
      "utf8",
    );
    fs.writeFileSync(
      path.join(options.worktreeDir, "manual-review-queue.json"),
      `${JSON.stringify(validated.queue, null, 2)}\n`,
      "utf8",
    );
  }
  copyMonitoringFiles(options.worktreeDir, options.monitoringDir);

  return {
    mode: validated.usedBackup ? "restored-from-backup" : "restored",
    branch,
    sourcesCount: Object.keys(validated.state.sources).length,
    openQueueItems: validated.queue.items.filter((i) => i.resolutionStatus === "open").length,
  };
}

export function persistDurableState(options: DurableStateOptions): PersistResult {
  const branch = options.branch ?? "monitoring-state";
  const remote = options.remote ?? "origin";
  const maxRetries = options.maxPushRetries ?? 3;
  const authorName = options.gitAuthorName ?? "FundraisingDirectory Monitor";
  const authorEmail = options.gitAuthorEmail ?? "monitoring@fundraisingdirectory.net";

  // Refuse to persist corrupt or incomplete monitoring output.
  const localValidated = validatePersistenceOutput(options.monitoringDir);

  if (!fs.existsSync(options.worktreeDir)) {
    throw new Error(`Monitoring worktree ${options.worktreeDir} does not exist. Run restoreDurableState first.`);
  }

  runGit(options.worktreeDir, ["config", "user.name", authorName]);
  runGit(options.worktreeDir, ["config", "user.email", authorEmail]);

  copyMonitoringFiles(options.monitoringDir, options.worktreeDir);
  runGit(options.worktreeDir, ["add", "--", ...MONITORING_STATE_FILES]);

  const status = runGit(options.worktreeDir, ["status", "--porcelain"]);
  if (!status) {
    return {
      committed: false,
      pushed: false,
      reconciledConcurrentUpdate: false,
      branch,
      commitSha: null,
    };
  }

  runGit(options.worktreeDir, ["commit", "-m", `Update monitoring state (${new Date().toISOString().slice(0, 10)}) [skip ci]`]);

  let reconciled = false;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const pushRes = tryGit(options.worktreeDir, ["push", remote, `HEAD:refs/heads/${branch}`]);
    if (pushRes.ok) {
      const sha = runGit(options.worktreeDir, ["rev-parse", "HEAD"]);
      return {
        committed: true,
        pushed: true,
        reconciledConcurrentUpdate: reconciled,
        branch,
        commitSha: sha,
      };
    }

    if (attempt === maxRetries) {
      throw new Error(`Failed to push monitoring state to ${remote}/${branch} after ${maxRetries} attempts: ${pushRes.stderr}`);
    }

    // Handle non-fast-forward concurrent update safely without force-push.
    runGit(options.worktreeDir, ["fetch", remote, `${branch}:refs/remotes/${remote}/${branch}`]);
    runGit(options.worktreeDir, ["reset", "--hard", `refs/remotes/${remote}/${branch}`]);

    const remoteValidated = validateDirectoryState(options.worktreeDir);
    const mergedState = mergeMonitoringStates(remoteValidated.state, localValidated.state);
    const mergedQueue = mergeReviewQueues(remoteValidated.queue, localValidated.queue);

    copyMonitoringFiles(options.monitoringDir, options.worktreeDir);
    fs.writeFileSync(
      path.join(options.worktreeDir, "source-monitor-state.json"),
      `${JSON.stringify(mergedState, null, 2)}\n`,
      "utf8",
    );
    fs.writeFileSync(
      path.join(options.worktreeDir, "source-monitor-state.bak.json"),
      `${JSON.stringify(mergedState, null, 2)}\n`,
      "utf8",
    );
    fs.writeFileSync(
      path.join(options.worktreeDir, "manual-review-queue.json"),
      `${JSON.stringify(mergedQueue, null, 2)}\n`,
      "utf8",
    );
    fs.writeFileSync(
      path.join(options.worktreeDir, "manual-review-queue.bak.json"),
      `${JSON.stringify(mergedQueue, null, 2)}\n`,
      "utf8",
    );

    runGit(options.worktreeDir, ["add", "--", ...MONITORING_STATE_FILES]);
    runGit(options.worktreeDir, [
      "commit",
      "--allow-empty",
      "-m",
      `Reconcile concurrent monitoring state (${new Date().toISOString().slice(0, 10)}) [skip ci]`,
    ]);
    reconciled = true;
  }

  throw new Error("Unreachable");
}
