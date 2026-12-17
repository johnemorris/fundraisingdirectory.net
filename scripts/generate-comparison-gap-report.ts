import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import { collectProviderComparisonDataGaps } from "../src/data/providerComparison.ts";
import type { CanonicalProvider } from "../src/data/providerSchema.ts";

const PROVIDERS_DIR = path.resolve("src/content/providers");
const OUTPUT_PATH = path.resolve("reports/provider-comparison-data-gaps.json");

const files = fs.readdirSync(PROVIDERS_DIR).filter((file) => file.endsWith(".yaml"));
const providers = files.map((file) =>
  yaml.load(fs.readFileSync(path.join(PROVIDERS_DIR, file), "utf8")) as CanonicalProvider,
);

const activeProviders = providers.filter(
  (provider) => !provider.meta.deleted && provider.status.lifecycle === "active",
);

const gapsByProvider = collectProviderComparisonDataGaps(activeProviders);
const attributeCounts: Record<string, number> = {};
for (const entry of gapsByProvider) {
  for (const attr of entry.missingAttributes) {
    attributeCounts[attr.key] = (attributeCounts[attr.key] ?? 0) + 1;
  }
}

const report = {
  generatedAt: new Date().toISOString().slice(0, 10),
  totalActiveProviders: activeProviders.length,
  providersWithGaps: gapsByProvider.length,
  missingAttributeCounts: attributeCounts,
  providers: gapsByProvider,
};

fs.writeFileSync(OUTPUT_PATH, `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(
  `Wrote ${OUTPUT_PATH}: ${report.providersWithGaps}/${report.totalActiveProviders} active providers have comparison gaps.`,
);
