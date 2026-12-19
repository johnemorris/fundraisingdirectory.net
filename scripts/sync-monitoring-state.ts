import path from "node:path";
import process from "node:process";
import { persistDurableState, restoreDurableState } from "../src/lib/provider-monitoring/gitState.ts";

const action = process.argv[2];
if (action !== "restore" && action !== "persist") {
  console.error("Usage: node scripts/sync-monitoring-state.ts <restore|persist> [--init]");
  process.exit(1);
}

const repoDir = path.resolve(".");
const worktreeDir = path.resolve(".tmp/monitoring-state-worktree");
const monitoringDir = path.resolve("reports/monitoring");
const branch = process.env.MONITORING_STATE_BRANCH || "monitoring-state";
const remote = process.env.MONITORING_STATE_REMOTE || "origin";
const allowInit = process.argv.includes("--init") || process.env.MONITORING_ALLOW_INIT === "1";

if (action === "restore") {
  const result = restoreDurableState({
    repoDir,
    worktreeDir,
    monitoringDir,
    branch,
    remote,
    allowInit,
    seedDir: monitoringDir,
  });
  console.log(
    `Monitoring state ${result.mode} from ${remote}/${result.branch}: ${result.sourcesCount} sources, ${result.openQueueItems} open review items.`,
  );
} else {
  const result = persistDurableState({
    repoDir,
    worktreeDir,
    monitoringDir,
    branch,
    remote,
  });
  if (!result.committed) {
    console.log(`Monitoring state unchanged on ${remote}/${result.branch}; no commit needed.`);
  } else {
    console.log(
      `Persisted monitoring state to ${remote}/${result.branch} (${result.commitSha})${result.reconciledConcurrentUpdate ? " after reconciling concurrent update" : ""}.`,
    );
  }
}
