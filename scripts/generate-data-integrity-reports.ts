import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";
import {
  COMPARISON_SECTIONS,
  structuredComparisonRecord,
} from "../src/data/providerComparison.ts";
import { ATTRIBUTE_APPLICABILITY_RULES } from "../src/data/methodApplicability.ts";
import { resolveProgramEconomics, type CanonicalProvider } from "../src/data/providerSchema.ts";

const PROVIDERS_DIR = path.resolve("src/content/providers");
const REPORTS_DIR = path.resolve("reports");
const BASELINE_PATH = path.join(REPORTS_DIR, "baseline-completeness-2026-12-17.json");

const HIGH_IMPACT_KEYS = new Set([
  "proceeds-profit",
  "platform-fee",
  "processing-fee",
  "upfront-cost",
  "minimum-commitment",
  "payout-timing",
]);

const QUESTION_MAP: Record<string, { question: string; why: string }> = {
  "proceeds-profit": {
    question: "What percentage or dollar amount of qualifying sales does the fundraising group receive?",
    why: "Prospective organizers need expected net proceeds to compare fundraising ROI across providers.",
  },
  "platform-fee": {
    question: "What platform fee percentage or flat fee (if any) applies to standard campaigns?",
    why: "Organizers must know how much of each dollar raised is retained by the platform.",
  },
  "processing-fee": {
    question: "What payment or credit-card processing fees apply, and can donors cover them?",
    why: "Processing fees directly affect net campaign proceeds.",
  },
  "upfront-cost": {
    question: "Is there any upfront cost, deposit, or starter fee required to launch a fundraiser?",
    why: "Schools and volunteer groups need to know out-of-pocket risk before committing.",
  },
  "minimum-commitment": {
    question: "Is there a minimum sales threshold, minimum order quantity, or minimum payout amount?",
    why: "Small groups risk earning $0 if an undisclosed minimum sales threshold is not met.",
  },
  "payout-timing": {
    question: "How and when are fundraising proceeds paid out after the event or campaign closes?",
    why: "Groups plan tournament deposits and school budgets around payout schedules.",
  },
  "setup-lead-time": {
    question: "How far in advance must an organization apply or schedule an event?",
    why: "Coordinators need lead-time visibility to meet school calendar deadlines.",
  },
  "fulfillment-time": {
    question: "What is the typical shipping or production timeline after orders close?",
    why: "Organizers must coordinate supporter delivery expectations.",
  },
  "online-ordering": {
    question: "Can supporters place qualifying orders online or via mobile app using a promo code?",
    why: "Online ordering expands reach beyond in-person attendees.",
  },
};

function loadActiveProviders(): CanonicalProvider[] {
  return fs
    .readdirSync(PROVIDERS_DIR)
    .filter((f) => f.endsWith(".yaml"))
    .sort()
    .map((f) => yaml.load(fs.readFileSync(path.join(PROVIDERS_DIR, f), "utf8")) as CanonicalProvider)
    .filter((p) => !p.meta.deleted && p.status.lifecycle === "active");
}

const providers = loadActiveProviders();
const totalPrograms = providers.reduce((s, p) => s + p.programs.length, 0);
const allRows = COMPARISON_SECTIONS.flatMap((sec) =>
  sec.rows.map((row) => ({ ...row, sectionId: sec.id, sectionTitle: sec.title })),
);

// 1. Prioritized Provider Outreach Report
const outreachEntries: Array<{
  slug: string;
  name: string;
  website: string;
  contact: { email: string | null; phone: string | null; notes: string | null };
  methods: string[];
  priority: "P1" | "P2";
  missingHighImpactKeys: string[];
  missingOtherKeys: string[];
  unansweredQuestions: string[];
  whyItMatters: string[];
  researchAttempted: Array<{ url: string; checked_at: string; status: string }>;
}> = [];

let finalKnown = 0;
let finalUnavailable = 0;
let finalNotApplicable = 0;
let researchedUnknownCells = 0;
let unresolvedMissingCells = 0;

const bySection: Record<string, { known: number; unavailable: number; notApplicable: number }> = {};
const byAttribute: Record<string, { known: number; unavailable: number; notApplicable: number }> = {};
const byMethod: Record<string, { providers: number; known: number; unavailable: number; notApplicable: number }> = {};
const providerMetrics: Array<{
  slug: string;
  name: string;
  methods: string[];
  known: number;
  unavailable: number;
  notApplicable: number;
  completenessPct: number;
}> = [];

for (const provider of providers) {
  const record = structuredComparisonRecord(provider);
  let pKnown = 0;
  let pUnavail = 0;
  let pNa = 0;
  const missingHighImpact: string[] = [];
  const missingOther: string[] = [];

  for (const row of allRows) {
    const cell = record.cells[row.key];
    bySection[row.sectionTitle] ??= { known: 0, unavailable: 0, notApplicable: 0 };
    byAttribute[row.key] ??= { known: 0, unavailable: 0, notApplicable: 0 };

    if (cell.state === "known") {
      finalKnown++;
      pKnown++;
      bySection[row.sectionTitle].known++;
      byAttribute[row.key].known++;
    } else if (cell.state === "unavailable") {
      finalUnavailable++;
      pUnavail++;
      bySection[row.sectionTitle].unavailable++;
      byAttribute[row.key].unavailable++;

      const econs = provider.programs.map((pr) =>
        resolveProgramEconomics(provider, pr, { includeExpired: true }),
      );
      const isResearchedUnknown =
        cell.qualifier?.includes("Not publicly disclosed") ||
        econs.some((e) => e?.status === "researched-unknown") ||
        provider.programs.some((pr) => pr.timing.status === "researched-unknown");
      if (isResearchedUnknown) researchedUnknownCells++;
      else unresolvedMissingCells++;

      if (HIGH_IMPACT_KEYS.has(row.key)) missingHighImpact.push(row.key);
      else missingOther.push(row.key);
    } else {
      finalNotApplicable++;
      pNa++;
      bySection[row.sectionTitle].notApplicable++;
      byAttribute[row.key].notApplicable++;
    }
  }

  for (const method of provider.classification.methods) {
    byMethod[method] ??= { providers: 0, known: 0, unavailable: 0, notApplicable: 0 };
    byMethod[method].providers++;
    byMethod[method].known += pKnown;
    byMethod[method].unavailable += pUnavail;
    byMethod[method].notApplicable += pNa;
  }

  const app = pKnown + pUnavail;
  providerMetrics.push({
    slug: provider.identity.slug,
    name: provider.identity.name,
    methods: [...provider.classification.methods],
    known: pKnown,
    unavailable: pUnavail,
    notApplicable: pNa,
    completenessPct: app > 0 ? Number(((pKnown / app) * 100).toFixed(1)) : 100,
  });

  if (missingHighImpact.length > 0) {
    const priority: "P1" | "P2" =
      missingHighImpact.some((k) => ["proceeds-profit", "platform-fee", "processing-fee", "upfront-cost"].includes(k))
        ? "P1"
        : "P2";
    const keysToAsk = [...missingHighImpact, ...missingOther].filter((k) => QUESTION_MAP[k]);
    outreachEntries.push({
      slug: provider.identity.slug,
      name: provider.identity.name,
      website: provider.identity.website,
      contact: {
        email: provider.identity.contact?.email ?? null,
        phone: provider.identity.contact?.phone ?? null,
        notes: provider.identity.contact?.notes ?? null,
      },
      methods: [...provider.classification.methods],
      priority,
      missingHighImpactKeys: missingHighImpact,
      missingOtherKeys: missingOther,
      unansweredQuestions: keysToAsk.map((k) => QUESTION_MAP[k].question),
      whyItMatters: [...new Set(keysToAsk.map((k) => QUESTION_MAP[k].why))],
      researchAttempted: provider.verification.sources.map((s) => ({
        url: s.url,
        checked_at: s.checked_at,
        status: s.status,
      })),
    });
  }
}

outreachEntries.sort((a, b) => {
  if (a.priority !== b.priority) return a.priority.localeCompare(b.priority);
  return b.missingHighImpactKeys.length - a.missingHighImpactKeys.length || a.name.localeCompare(b.name);
});

const outreachJson = {
  generatedAt: "2026-12-17",
  authorizationNote: "PREPARATION ONLY — Do not send emails or contact providers without owner authorization.",
  totalProvidersRequiringOutreach: outreachEntries.length,
  p1Count: outreachEntries.filter((e) => e.priority === "P1").length,
  p2Count: outreachEntries.filter((e) => e.priority === "P2").length,
  providers: outreachEntries,
};

fs.writeFileSync(
  path.join(REPORTS_DIR, "provider-outreach-2026-12-17.json"),
  `${JSON.stringify(outreachJson, null, 2)}\n`,
  "utf8",
);

const outreachMd = [
  "# Prioritized Provider Outreach Report — 2026-12-17",
  "",
  "> **Status:** Preparation only. Do **not** send emails or contact providers without owner authorization.",
  "",
  `- **Providers queued for outreach:** ${outreachJson.totalProvidersRequiringOutreach} (P1: ${outreachJson.p1Count}, P2: ${outreachJson.p2Count})`,
  "",
  "## P1 Outreach Priorities (Core Earnings, Fees, or Upfront Terms Missing)",
  "",
  "| Provider | Methods | Missing High-Impact Terms | Suggested Questions |",
  "|---|---|---|---|",
  ...outreachEntries
    .filter((e) => e.priority === "P1")
    .map((e) => `| [${e.name}](${e.website}) (\`${e.slug}\`) | ${e.methods.join(", ")} | ${e.missingHighImpactKeys.join(", ")} | ${e.unansweredQuestions.slice(0, 2).join(" / ")} |`),
  "",
  "## P2 Outreach Priorities (Minimums or Payout Timing Missing)",
  "",
  "| Provider | Methods | Missing High-Impact Terms | Suggested Questions |",
  "|---|---|---|---|",
  ...outreachEntries
    .filter((e) => e.priority === "P2")
    .slice(0, 25)
    .map((e) => `| [${e.name}](${e.website}) (\`${e.slug}\`) | ${e.methods.join(", ")} | ${e.missingHighImpactKeys.join(", ")} | ${e.unansweredQuestions.slice(0, 2).join(" / ")} |`),
  "",
];

fs.writeFileSync(
  path.join(REPORTS_DIR, "provider-outreach-2026-12-17.md"),
  `${outreachMd.join("\n")}\n`,
  "utf8",
);

// 2. Before-and-After Completeness Report
const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, "utf8"));
const finalApplicable = finalKnown + finalUnavailable;
const finalCompletenessPct = Number(((finalKnown / finalApplicable) * 100).toFixed(2));
const finalDispositionCoveragePct = Number(
  (((finalKnown + researchedUnknownCells) / finalApplicable) * 100).toFixed(2),
);

const correctedBaselineKnown = 1517;
const correctedBaselineApplicable = 2040;
const correctedBaselinePct = 74.36;

const beforeAfter = {
  generatedAt: "2026-12-17",
  totalActiveProviders: providers.length,
  totalActivePrograms: totalPrograms,
  originalBaseline: baseline.originalBaseline,
  correctedBaseline: {
    known: correctedBaselineKnown,
    unavailable: 523,
    notApplicable: 585,
    applicable: correctedBaselineApplicable,
    completenessPct: correctedBaselinePct,
  },
  finalMetrics: {
    known: finalKnown,
    unavailable: finalUnavailable,
    notApplicable: finalNotApplicable,
    applicable: finalApplicable,
    verifiedCompletenessPct: finalCompletenessPct,
    researchedUnknownCells,
    unresolvedMissingCells,
    researchDispositionCoveragePct: finalDispositionCoveragePct,
  },
  improvements: {
    vsOriginalBaselinePctPoints: Number((finalCompletenessPct - baseline.originalBaseline.completenessPct).toFixed(2)),
    vsCorrectedBaselinePctPoints: Number((finalCompletenessPct - correctedBaselinePct).toFixed(2)),
    netNewlyPopulatedCells: finalKnown - correctedBaselineKnown,
    unavailableReduction: baseline.originalBaseline.unavailable - finalUnavailable,
    unassessedProvidersRemaining: providers.filter((p) => p.verification.completeness === "unassessed").length,
    providersRequiringOutreach: outreachEntries.length,
  },
  byMethod,
  bySection,
  byAttribute,
  highestImpactRemainingGaps: Object.entries(byAttribute)
    .map(([key, v]) => ({ key, unavailable: v.unavailable, known: v.known, notApplicable: v.notApplicable }))
    .filter((x) => x.unavailable > 0)
    .sort((a, b) => b.unavailable - a.unavailable),
  providerCompletenessSummary: providerMetrics.sort((a, b) => a.completenessPct - b.completenessPct || a.name.localeCompare(b.name)),
};

fs.writeFileSync(
  path.join(REPORTS_DIR, "data-integrity-before-after-2026-12-17.json"),
  `${JSON.stringify(beforeAfter, null, 2)}\n`,
  "utf8",
);

const beforeAfterMd = [
  "# Provider Data Integrity & Enrichment — Before-and-After Report (2026-12-17)",
  "",
  `- **Active providers audited:** ${beforeAfter.totalActiveProviders}`,
  `- **Active fundraising programs audited:** ${beforeAfter.totalActivePrograms}`,
  `- **Unassessed providers remaining:** ${beforeAfter.improvements.unassessedProvidersRemaining} (down from 5)`,
  `- **Providers queued for outreach:** ${beforeAfter.improvements.providersRequiringOutreach}`,
  "",
  "## Completeness Comparison",
  "",
  "| Metric | Known | Unavailable | Not Applicable | Applicable | Verified Completeness |",
  "|---|---:|---:|---:|---:|---:|",
  `| Original Baseline | ${beforeAfter.originalBaseline.known} | ${beforeAfter.originalBaseline.unavailable} | ${beforeAfter.originalBaseline.notApplicable} | ${beforeAfter.originalBaseline.applicable} | **${beforeAfter.originalBaseline.completenessPct}%** |`,
  `| Corrected Baseline (Applicability Fixed) | ${beforeAfter.correctedBaseline.known} | ${beforeAfter.correctedBaseline.unavailable} | ${beforeAfter.correctedBaseline.notApplicable} | ${beforeAfter.correctedBaseline.applicable} | **${beforeAfter.correctedBaseline.completenessPct}%** |`,
  `| Final Enriched State | ${beforeAfter.finalMetrics.known} | ${beforeAfter.finalMetrics.unavailable} | ${beforeAfter.finalMetrics.notApplicable} | ${beforeAfter.finalMetrics.applicable} | **${beforeAfter.finalMetrics.verifiedCompletenessPct}%** |`,
  "",
  `- **Improvement vs. Original Baseline:** +${beforeAfter.improvements.vsOriginalBaselinePctPoints} percentage points`,
  `- **Improvement vs. Corrected Baseline:** +${beforeAfter.improvements.vsCorrectedBaselinePctPoints} percentage points (+${beforeAfter.improvements.netNewlyPopulatedCells} verified populated cells)`,
  `- **Research Disposition Coverage:** **${beforeAfter.finalMetrics.researchDispositionCoveragePct}%**`,
  "",
  "## Completeness by Comparison Section",
  "",
  "| Section | Known | Unavailable | Not Applicable | Verified Completeness |",
  "|---|---:|---:|---:|---:|",
  ...Object.entries(bySection).map(([sec, v]) => {
    const app = v.known + v.unavailable;
    return `| ${sec} | ${v.known} | ${v.unavailable} | ${v.notApplicable} | ${app > 0 ? ((v.known / app) * 100).toFixed(1) : "100.0"}% |`;
  }),
  "",
  "## Completeness by Fundraising Method",
  "",
  "| Method | Providers | Known | Unavailable | N/A | Verified Completeness |",
  "|---|---:|---:|---:|---:|---:|",
  ...Object.entries(byMethod)
    .sort((a, b) => b[1].providers - a[1].providers)
    .map(([m, v]) => {
      const app = v.known + v.unavailable;
      return `| \`${m}\` | ${v.providers} | ${v.known} | ${v.unavailable} | ${v.notApplicable} | ${app > 0 ? ((v.known / app) * 100).toFixed(1) : "100.0"}% |`;
    }),
  "",
  "## Highest-Impact Remaining Gaps",
  "",
  "| Attribute | Known | Unavailable | Not Applicable |",
  "|---|---:|---:|---:|",
  ...beforeAfter.highestImpactRemainingGaps.map(
    (g) => `| \`${g.key}\` | ${g.known} | ${g.unavailable} | ${g.notApplicable} |`,
  ),
  "",
];

fs.writeFileSync(
  path.join(REPORTS_DIR, "data-integrity-before-after-2026-12-17.md"),
  `${beforeAfterMd.join("\n")}\n`,
  "utf8",
);

console.log(`Outreach report: ${outreachJson.totalProvidersRequiringOutreach} providers (P1=${outreachJson.p1Count}, P2=${outreachJson.p2Count})`);
console.log(`Before-and-after report written. Final completeness: ${finalCompletenessPct}% (${finalKnown}/${finalApplicable}), disposition coverage: ${finalDispositionCoveragePct}%`);
