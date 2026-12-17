import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import {
  COMPARISON_SECTIONS,
  structuredComparisonRecord,
  type ComparisonCell,
} from "../src/data/providerComparison.ts";
import { resolveProgramEconomics, type CanonicalProvider } from "../src/data/providerSchema.ts";

export type BaselineDisposition =
  | "verified-populated"
  | "existing-evidence-not-incorporated"
  | "incorrectly-extracted-or-mapped"
  | "conflicting-or-outdated-evidence"
  | "applicable-but-missing"
  | "not-applicable"
  | "not-publicly-disclosed"
  | "research-incomplete";

const PROVIDERS_DIR = path.resolve("src/content/providers");
const REPORT_DIR = path.resolve("reports");

function loadActiveProviders(): CanonicalProvider[] {
  const files = fs.readdirSync(PROVIDERS_DIR).filter((f) => f.endsWith(".yaml")).sort();
  return files
    .map((f) => yaml.load(fs.readFileSync(path.join(PROVIDERS_DIR, f), "utf8")) as CanonicalProvider)
    .filter((p) => !p.meta.deleted && p.status.lifecycle === "active");
}

function hasTextMatch(texts: string[], pattern: RegExp): boolean {
  return texts.some((t) => pattern.test(t));
}

function classifyDisposition(
  provider: CanonicalProvider,
  rowKey: string,
  cell: ComparisonCell,
): { disposition: BaselineDisposition; note?: string } {
  const econList = provider.programs.map((prog) =>
    resolveProgramEconomics(provider, prog, { includeExpired: true }),
  );
  const allEconKnown = econList.every((e) => e?.status === "known");
  const anyEconNotResearched = econList.some((e) => !e || e.status === "not-researched");
  const anyEconResearchedUnknown = econList.some((e) => e?.status === "researched-unknown");
  const econNotes = [
    ...(provider.economics?.notes ?? []),
    ...provider.programs.flatMap((p) => p.economics?.notes ?? []),
  ];

  const allReqKnown = provider.programs.every((p) => p.requirements.status === "known");
  const anyReqNotResearched = provider.programs.some((p) => p.requirements.status === "not-researched");
  const anyReqResearchedUnknown = provider.programs.some((p) => p.requirements.status === "researched-unknown");

  const allTimKnown = provider.programs.every((p) => p.timing.status === "known");
  const anyTimNotResearched = provider.programs.some((p) => p.timing.status === "not-researched");
  const anyTimResearchedUnknown = provider.programs.some((p) => p.timing.status === "researched-unknown");
  const timNotes = provider.programs.flatMap((p) => p.timing.notes ?? []);

  const isDisputedOrNeedsRecheck =
    provider.verification.review_status === "disputed" ||
    provider.verification.review_status === "needs-recheck" ||
    provider.verification.review_status === "stale";

  // Check for mapping / extraction defects first
  if (rowKey === "legal-status" && !allReqKnown && cell.state === "known") {
    return {
      disposition: "incorrectly-extracted-or-mapped",
      note: "Falls back to classification.organizations as known when requirements.status !== known",
    };
  }
  if (
    (rowKey === "age-grade" || rowKey === "group-size" || rowKey === "participation-restrictions") &&
    !allReqKnown &&
    cell.state === "not-applicable"
  ) {
    return {
      disposition: "incorrectly-extracted-or-mapped",
      note: "Marked not-applicable even though requirements.status !== known",
    };
  }
  if (rowKey === "financial-conditions" && !allEconKnown && cell.state === "not-applicable") {
    return {
      disposition: "incorrectly-extracted-or-mapped",
      note: "Marked not-applicable even though economics.status !== known",
    };
  }

  // Conflicting or outdated evidence on known cells
  if (cell.state === "known" && isDisputedOrNeedsRecheck) {
    const hasClaimFlag = provider.verification.sources.some((s) =>
      s.status === "disputed" || s.status === "needs-recheck" || s.status === "stale" ||
      s.supports.some((c) => c.status === "disputed" || c.status === "needs-recheck" || c.status === "stale"),
    );
    if (hasClaimFlag && ["payout-timing", "proceeds-profit", "minimum-commitment", "legal-status"].includes(rowKey)) {
      return {
        disposition: "conflicting-or-outdated-evidence",
        note: `verification.review_status=${provider.verification.review_status}`,
      };
    }
  }

  if (cell.state === "known") {
    return { disposition: "verified-populated" };
  }

  if (cell.state === "not-applicable") {
    return { disposition: "not-applicable" };
  }

  // cell.state === "unavailable"
  if (["platform-fee", "processing-fee", "proceeds-profit", "upfront-cost", "minimum-commitment"].includes(rowKey)) {
    if (anyEconNotResearched || provider.verification.completeness === "unassessed") {
      return { disposition: "research-incomplete" };
    }
    if (rowKey === "upfront-cost" && econNotes.length > 0 && hasTextMatch(econNotes, /upfront|no fee|free to|cost \$0|no cost/i)) {
      return { disposition: "existing-evidence-not-incorporated", note: "Upfront cost mentioned in economics.notes" };
    }
    if (rowKey === "minimum-commitment" && hasTextMatch([...econNotes, ...provider.programs.map((p) => p.requirements.editorial_summary ?? "")], /minimum|at least \$|\$\d+ minimum/i)) {
      return { disposition: "existing-evidence-not-incorporated", note: "Minimum mentioned in notes/editorial_summary" };
    }
    if (rowKey === "platform-fee" && hasTextMatch(econNotes, /platform fee|no platform|free platform|0% platform/i)) {
      return { disposition: "existing-evidence-not-incorporated", note: "Platform fee mentioned in economics.notes" };
    }
    if (rowKey === "processing-fee" && hasTextMatch(econNotes, /processing|stripe|card fee|2\.9%|transaction fee/i)) {
      return { disposition: "existing-evidence-not-incorporated", note: "Processing fee mentioned in economics.notes" };
    }
    if (anyEconResearchedUnknown) {
      return { disposition: "not-publicly-disclosed" };
    }
    return { disposition: "applicable-but-missing" };
  }

  if (["setup-lead-time", "payout-timing", "fulfillment-time"].includes(rowKey)) {
    if (anyTimNotResearched || provider.verification.completeness === "unassessed") {
      return { disposition: "research-incomplete" };
    }
    if (rowKey === "setup-lead-time" && hasTextMatch(timNotes, /setup|lead time|advance|before|days|weeks|minutes|hours/i)) {
      return { disposition: "existing-evidence-not-incorporated", note: "Setup timing mentioned in timing.notes" };
    }
    if (rowKey === "payout-timing" && hasTextMatch(timNotes, /payout|check|deposit|paid|days|weeks|monthly|quarterly/i)) {
      return { disposition: "existing-evidence-not-incorporated", note: "Payout timing mentioned in timing.notes" };
    }
    if (rowKey === "fulfillment-time" && hasTextMatch([...timNotes, ...provider.programs.flatMap((p) => p.logistics.notes)], /ship|deliver|fulfill|weeks|days/i)) {
      return { disposition: "existing-evidence-not-incorporated", note: "Fulfillment timing mentioned in timing/logistics notes" };
    }
    if (anyTimResearchedUnknown) {
      return { disposition: "not-publicly-disclosed" };
    }
    return { disposition: "applicable-but-missing" };
  }

  if (["online-ordering", "inventory-model", "fulfillment-method"].includes(rowKey)) {
    if (provider.verification.completeness === "unassessed") {
      return { disposition: "research-incomplete" };
    }
    const progText = [
      provider.content.summary,
      provider.content.how_it_works,
      ...provider.programs.map((p) => p.summary),
      ...provider.programs.flatMap((p) => p.logistics.notes),
    ];
    if (rowKey === "online-ordering" && hasTextMatch(progText, /online|e-commerce|web store|online store|mobile order|digital/i)) {
      return { disposition: "existing-evidence-not-incorporated", note: "Online ordering capability described in prose/logistics" };
    }
    return { disposition: "applicable-but-missing" };
  }

  if (anyReqNotResearched) return { disposition: "research-incomplete" };
  if (anyReqResearchedUnknown) return { disposition: "not-publicly-disclosed" };
  return { disposition: "applicable-but-missing" };
}

const providers = loadActiveProviders();
const totalPrograms = providers.reduce((s, p) => s + p.programs.length, 0);
const allRows = COMPARISON_SECTIONS.flatMap((sec) =>
  sec.rows.map((row) => ({ ...row, sectionId: sec.id, sectionTitle: sec.title })),
);

const dispositionCounts: Record<BaselineDisposition, number> = {
  "verified-populated": 0,
  "existing-evidence-not-incorporated": 0,
  "incorrectly-extracted-or-mapped": 0,
  "conflicting-or-outdated-evidence": 0,
  "applicable-but-missing": 0,
  "not-applicable": 0,
  "not-publicly-disclosed": 0,
  "research-incomplete": 0,
};

let origKnown = 0;
let origUnavailable = 0;
let origNotApplicable = 0;

const bySection: Record<string, { known: number; unavailable: number; notApplicable: number }> = {};
const byAttribute: Record<string, { known: number; unavailable: number; notApplicable: number; dispositions: Record<string, number> }> = {};
const byMethod: Record<string, { providers: number; known: number; unavailable: number; notApplicable: number }> = {};
const providerSummaries: Array<{
  slug: string;
  name: string;
  methods: string[];
  programs: number;
  completeness: string;
  known: number;
  unavailable: number;
  notApplicable: number;
  verifiedCompletenessPct: number;
  researchIncompleteCount: number;
}> = [];

for (const provider of providers) {
  const record = structuredComparisonRecord(provider);
  let pKnown = 0;
  let pUnavailable = 0;
  let pNa = 0;
  let pResearchIncomplete = 0;

  for (const row of allRows) {
    const cell = record.cells[row.key];
    if (cell.state === "known") {
      origKnown++;
      pKnown++;
    } else if (cell.state === "unavailable") {
      origUnavailable++;
      pUnavailable++;
    } else {
      origNotApplicable++;
      pNa++;
    }

    bySection[row.sectionTitle] ??= { known: 0, unavailable: 0, notApplicable: 0 };
    if (cell.state === "known") bySection[row.sectionTitle].known++;
    else if (cell.state === "unavailable") bySection[row.sectionTitle].unavailable++;
    else bySection[row.sectionTitle].notApplicable++;

    const { disposition } = classifyDisposition(provider, row.key, cell);
    dispositionCounts[disposition]++;
    if (disposition === "research-incomplete") pResearchIncomplete++;

    byAttribute[row.key] ??= { known: 0, unavailable: 0, notApplicable: 0, dispositions: {} };
    if (cell.state === "known") byAttribute[row.key].known++;
    else if (cell.state === "unavailable") byAttribute[row.key].unavailable++;
    else byAttribute[row.key].notApplicable++;
    byAttribute[row.key].dispositions[disposition] = (byAttribute[row.key].dispositions[disposition] ?? 0) + 1;
  }

  for (const method of provider.classification.methods) {
    byMethod[method] ??= { providers: 0, known: 0, unavailable: 0, notApplicable: 0 };
    byMethod[method].providers++;
    byMethod[method].known += pKnown;
    byMethod[method].unavailable += pUnavailable;
    byMethod[method].notApplicable += pNa;
  }

  const applicable = pKnown + pUnavailable;
  providerSummaries.push({
    slug: provider.identity.slug,
    name: provider.identity.name,
    methods: [...provider.classification.methods],
    programs: provider.programs.length,
    completeness: provider.verification.completeness,
    known: pKnown,
    unavailable: pUnavailable,
    notApplicable: pNa,
    verifiedCompletenessPct: applicable > 0 ? Number(((pKnown / applicable) * 100).toFixed(1)) : 100,
    researchIncompleteCount: pResearchIncomplete,
  });
}

const origApplicable = origKnown + origUnavailable;
const origCompletenessPct = Number(((origKnown / origApplicable) * 100).toFixed(2));
const totalCells = providers.length * allRows.length;
const nonNaDispositions = totalCells - dispositionCounts["not-applicable"];
const verifiedPopulatedPct = Number(((dispositionCounts["verified-populated"] / nonNaDispositions) * 100).toFixed(2));
const researchDispositionCoveragePct = Number(
  (((dispositionCounts["verified-populated"] + dispositionCounts["not-publicly-disclosed"]) / nonNaDispositions) * 100).toFixed(2),
);

const report = {
  generatedAt: new Date().toISOString().slice(0, 10),
  totalActiveProviders: providers.length,
  totalActivePrograms: totalPrograms,
  comparisonAttributesPerProvider: allRows.length,
  totalCells,
  originalBaseline: {
    known: origKnown,
    unavailable: origUnavailable,
    notApplicable: origNotApplicable,
    applicable: origApplicable,
    completenessPct: origCompletenessPct,
  },
  dispositionBreakdown: dispositionCounts,
  correctedDenominatorEstimate: {
    applicableCells: nonNaDispositions,
    verifiedPopulated: dispositionCounts["verified-populated"],
    verifiedCompletenessPct: verifiedPopulatedPct,
    researchDispositionCoveragePct,
  },
  bySection,
  byAttribute,
  byMethod,
  lowestCompletenessProviders: [...providerSummaries]
    .sort((a, b) => a.verifiedCompletenessPct - b.verifiedCompletenessPct || a.name.localeCompare(b.name))
    .slice(0, 25),
};

fs.mkdirSync(REPORT_DIR, { recursive: true });
const jsonPath = path.join(REPORT_DIR, "baseline-completeness-2026-12-17.json");
fs.writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

const mdLines = [
  "# Baseline Completeness Report — 2026-12-17",
  "",
  `- **Active providers audited:** ${report.totalActiveProviders}`,
  `- **Active fundraising programs audited:** ${report.totalActivePrograms}`,
  `- **Comparison attributes per provider:** ${report.comparisonAttributesPerProvider} (${report.totalCells} total provider-attribute cells)`,
  "",
  "## Original Baseline (Current `structuredComparisonRecord`)",
  "",
  `- **Known:** ${origKnown}`,
  `- **Unavailable:** ${origUnavailable}`,
  `- **Not applicable:** ${origNotApplicable}`,
  `- **Applicable (Known + Unavailable):** ${origApplicable}`,
  `- **Original Baseline Completeness:** **${origCompletenessPct}%**`,
  "",
  "## Baseline Disposition Classification",
  "",
  "| Disposition | Count | Share of Total Cells |",
  "|---|---:|---:|",
  ...Object.entries(dispositionCounts).map(
    ([k, v]) => `| \`${k}\` | ${v} | ${((v / totalCells) * 100).toFixed(1)}% |`,
  ),
  "",
  `- **Verified completeness (verified-populated / applicable):** **${verifiedPopulatedPct}%**`,
  `- **Research disposition coverage ((verified-populated + not-publicly-disclosed) / applicable):** **${researchDispositionCoveragePct}%**`,
  "",
  "## Completeness by Attribute",
  "",
  "| Attribute | Known | Unavailable | Not Applicable | Applicable Completeness |",
  "|---|---:|---:|---:|---:|",
  ...Object.entries(byAttribute).map(([k, v]) => {
    const app = v.known + v.unavailable;
    const pct = app > 0 ? ((v.known / app) * 100).toFixed(1) : "100.0";
    return `| \`${k}\` | ${v.known} | ${v.unavailable} | ${v.notApplicable} | ${pct}% |`;
  }),
  "",
  "## Lowest Completeness Providers (Bottom 20)",
  "",
  "| Provider | Methods | Programs | Known | Unavailable | N/A | Completeness |",
  "|---|---|---:|---:|---:|---:|---:|",
  ...report.lowestCompletenessProviders.slice(0, 20).map(
    (p) => `| \`${p.slug}\` | ${p.methods.join(", ")} | ${p.programs} | ${p.known} | ${p.unavailable} | ${p.notApplicable} | ${p.verifiedCompletenessPct}% |`,
  ),
  "",
];

const mdPath = path.join(REPORT_DIR, "baseline-completeness-2026-12-17.md");
fs.writeFileSync(mdPath, `${mdLines.join("\n")}\n`, "utf8");
console.log(`Wrote ${jsonPath} and ${mdPath}`);
console.log(`Original baseline: ${origKnown}/${origApplicable} (${origCompletenessPct}%) | Verified: ${verifiedPopulatedPct}% | Disposition coverage: ${researchDispositionCoveragePct}%`);
