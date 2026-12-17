import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import {
  loadReviewQueue,
  resolveReviewItem,
  runSourceMonitoring,
} from "../src/lib/provider-monitoring/monitor.ts";

function option(name: string): string | undefined {
  const idx = process.argv.indexOf(name);
  return idx >= 0 ? process.argv[idx + 1] : undefined;
}

const resolveTarget = option("--resolve");
if (resolveTarget) {
  const monitoringDir = path.resolve(option("--monitoring-dir") ?? "reports/monitoring");
  const queuePath = path.join(monitoringDir, "manual-review-queue.json");
  const nowIso = new Date().toISOString();
  const queue = loadReviewQueue(queuePath, nowIso);
  const resolved = resolveReviewItem(queue, resolveTarget, option("--note") ?? null, nowIso);
  fs.writeFileSync(queuePath, `${JSON.stringify(queue, null, 2)}\n`, "utf8");
  console.log(`Resolved ${resolved} open review item(s) matching "${resolveTarget}".`);
  process.exit(0);
}

const limitArg = option("--limit");
const concurrencyArg = option("--concurrency");
const delayArg = option("--delay-ms");
const dryRun = process.argv.includes("--dry-run");

const report = await runSourceMonitoring({
  dryRun,
  limit: limitArg ? Number(limitArg) : undefined,
  concurrency: concurrencyArg ? Number(concurrencyArg) : undefined,
  domainDelayMs: delayArg ? Number(delayArg) : undefined,
});

console.log(
  `Monitoring complete (${report.durationMs}ms): checked ${report.sourcesChecked}/${report.uniqueSourceUrlsDiscovered} unique sources across ${report.activeProvidersCovered} active providers (${report.fundraisingProgramsCovered} programs).`,
);
console.log(
  `Open review items: ${report.outstandingReviewItems} (P1=${report.countsByPriority.P1}, P2=${report.countsByPriority.P2}, P3=${report.countsByPriority.P3}).`,
);
