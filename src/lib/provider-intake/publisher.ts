import { writeFile } from "node:fs/promises";
import path from "node:path";
import { dump } from "js-yaml";
import type { CanonicalProvider } from "../../data/providerSchema.ts";
import { normalizedName } from "./normalize.ts";
import { validateCanonicalCandidate } from "./validate.ts";
import type {
  DuplicateAssessment,
  ExistingProviderRecord,
  FieldDiff,
  PublicationPreview,
  ValidationIssue,
} from "./types.ts";

const ORIGIN_MAP = {
  "internal-research": "editorial-research",
  "bulk-import": "web-research",
  "provider-submission": "provider-submission",
  "organization-submission": "provider-submission",
  "claim-update": "editorial-research",
  "automated-research-assist": "web-research",
} as const;

function padId(prefix: "prov" | "prog" | "src", value: number): string {
  return `${prefix}_${String(value).padStart(6, "0")}`;
}

export interface PublicationIdAllocator {
  provider: () => string;
  program: () => string;
  source: () => string;
}

export function createPublicationIdAllocator(existingRecords: ExistingProviderRecord[]): PublicationIdAllocator {
  const LOCAL_BATCH_MIN = 500000;
  const usedProviders = new Set(existingRecords.map(({ data }) => Number(data.meta.id.slice(5))));
  const usedPrograms = new Set(existingRecords.flatMap(({ data }) => data.programs.map((entry) => Number(entry.id.slice(5)))));
  const usedSources = new Set(existingRecords.flatMap(({ data }) => data.verification.sources.map((entry) => Number(entry.id.slice(4)))));
  const nextUnique = (start: number, used: Set<number>) => {
    let candidate = start + 1;
    while (used.has(candidate)) candidate++;
    used.add(candidate);
    return candidate;
  };
  let provider = Math.max(0, ...[...usedProviders].filter((n) => n < LOCAL_BATCH_MIN));
  let program = Math.max(0, ...[...usedPrograms].filter((n) => n < LOCAL_BATCH_MIN));
  let source = Math.max(0, ...[...usedSources].filter((n) => n < LOCAL_BATCH_MIN));
  return {
    provider: () => padId("prov", provider = nextUnique(provider, usedProviders)),
    program: () => padId("prog", program = nextUnique(program, usedPrograms)),
    source: () => padId("src", source = nextUnique(source, usedSources)),
  };
}

function compact<T extends Record<string, any>>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, entry]) => entry !== undefined)) as Partial<T>;
}

function mergeProvided(base: any, patch: any): any {
  if (patch === undefined) return structuredClone(base);
  if (Array.isArray(patch) || patch === null || typeof patch !== "object") return structuredClone(patch);
  const output = base && typeof base === "object" && !Array.isArray(base) ? structuredClone(base) : {};
  Object.entries(patch).forEach(([key, value]) => {
    if (value !== undefined) output[key] = mergeProvided(output[key], value);
  });
  return output;
}

function canonicalSourcePatch(source: Record<string, any>, id?: string) {
  return compact({
    id: source.id ?? id,
    type: source.source_type,
    url: source.url,
    title: source.title === undefined ? undefined : source.title,
    checked_at: source.checked_at,
    status: source.status,
    supports: source.supports,
    notes: source.notes === undefined ? undefined : source.notes,
  });
}

function mapNewSources(sources: Record<string, any>[] | undefined, nextSourceId: () => string) {
  return sources?.map((source) => mergeProvided({
    id: nextSourceId(),
    title: null,
    status: "current",
    supports: [],
    notes: null,
  }, canonicalSourcePatch(source)));
}

function mergeSupportedClaims(existing: Record<string, any>[], incoming: Record<string, any>[]) {
  const output = structuredClone(existing);
  incoming.forEach((claim) => {
    const index = output.findIndex((current) => current.path === claim.path);
    if (index >= 0) output[index] = mergeProvided(output[index], claim);
    else output.push(claim);
  });
  return output;
}

const CANONICAL_SOURCE_REDIRECT_ALIASES = new Map<string, string>([
  [
    "https://help.givebutter.com/en/articles/17234450-how-to-manage-your-event-tickets",
    "https://help.givebutter.com/en/articles/17234450-how-to-manage-your-event-tickets-in-the-givebutter-portal",
  ],
]);

function normalizeSourceComparisonUrl(url: string | undefined | null): string {
  if (!url) return "";
  try {
    const parsed = new URL(url.trim());
    parsed.protocol = parsed.protocol.toLowerCase();
    parsed.hostname = parsed.hostname.toLowerCase();
    return parsed.toString();
  } catch {
    return url.trim();
  }
}

export function resolveCanonicalSourceUrl(url: string | undefined | null): string {
  const normalized = normalizeSourceComparisonUrl(url);
  return CANONICAL_SOURCE_REDIRECT_ALIASES.get(normalized) ?? normalized;
}

function isOlderOrEqualCheckDate(incoming: string | undefined, existing: string | undefined): boolean {
  if (!incoming || !existing) return false;
  return incoming <= existing;
}

function mergeSources(existing: Record<string, any>[], incoming: Record<string, any>[], nextSourceId: () => string) {
  const output = structuredClone(existing);
  incoming.forEach((source) => {
    const incomingCanonicalUrl = resolveCanonicalSourceUrl(source.url);
    const index = output.findIndex((current) => {
      if (source.id && current.id === source.id) return true;
      return Boolean(incomingCanonicalUrl) && resolveCanonicalSourceUrl(current.url) === incomingCanonicalUrl;
    });
    if (index >= 0) {
      const current = output[index];
      const patch = canonicalSourcePatch(source);
      const isRedirectAlias = Boolean(source.url)
        && normalizeSourceComparisonUrl(source.url) !== normalizeSourceComparisonUrl(current.url)
        && incomingCanonicalUrl === resolveCanonicalSourceUrl(current.url);
      if (isRedirectAlias) {
        // Preserve canonical URL and avoid letting older redirect-alias snapshots overwrite newer corrections.
        delete patch.url;
        if (isOlderOrEqualCheckDate(source.checked_at, current.checked_at)) {
          delete patch.title;
          delete patch.checked_at;
          delete patch.status;
          delete patch.notes;
        }
      }
      if (source.supports !== undefined) {
        patch.supports = source.supports_mode === "replace"
          ? structuredClone(source.supports)
          : mergeSupportedClaims(current.supports, source.supports);
      }
      output[index] = mergeProvided(current, patch);
    }
    else {
      const patch = canonicalSourcePatch(source);
      if (incomingCanonicalUrl && incomingCanonicalUrl !== normalizeSourceComparisonUrl(source.url)) {
        patch.url = incomingCanonicalUrl;
      }
      output.push(mergeProvided({
        id: nextSourceId(),
        title: null,
        status: "current",
        supports: [],
        notes: null,
      }, patch));
    }
  });
  return output;
}

const EMPTY_ECONOMICS = { status: "not-researched", arrangements: [], notes: [] };
const EMPTY_REQUIREMENTS = {
  status: "not-researched",
  legal_status: [],
  age_range: null,
  grade_range: null,
  participation_requirements: [],
  minimum_group_size: null,
  minimum_order: null,
  minimum_sales: null,
  other_restrictions: [],
  editorial_summary: null,
};
const EMPTY_TIMING = {
  status: "not-researched",
  setup_lead_time: null,
  campaign_duration: null,
  fulfillment_time: null,
  funds_available_time: null,
  payout_time: null,
  payout_schedules: [],
  notes: [],
};
const EMPTY_LOGISTICS = { status: "not-researched", notes: [] };
const EMPTY_COMMERCIAL_RESEARCH = {
  affiliate_status: "unknown",
  affiliate_program_url: null,
  affiliate_network: null,
  commission_structure: null,
  cookie_duration_days: null,
  eligibility_requirements: null,
  checked_at: null,
  approved_destination_url: null,
  internal_notes: null,
};

function canonicalProgramPatch(program: Record<string, any>): Record<string, any> {
  return compact({
    id: program.id,
    name: program.name,
    slug: program.slug,
    url: program.url,
    method: program.method,
    products_services: program.products_services,
    channels: program.channels,
    online_ordering: program.online_ordering,
    fulfillment: program.fulfillment,
    inventory_model: program.inventory_model,
    upfront_cost: program.upfront_cost,
    ease_to_raise: program.ease_to_raise,
    summary: program.summary,
    beneficiary: program.beneficiary,
    availability_state: program.availability_state,
    geographic_restriction: program.geographic_restriction,
    feature_availability: program.feature_availability,
    local_discovery: program.local_discovery,
    economics_mode: program.economics_mode,
    economics: program.economics,
    requirements: program.requirements,
    timing: program.timing,
    logistics: program.logistics,
    outcomes: program.outcomes,
    capabilities: program.capabilities,
    beneficiary_types: program.beneficiary_types,
    cause_areas: program.cause_areas,
    activity_subtypes: program.activity_subtypes,
  });
}

function programMatches(existing: Record<string, any>, incoming: Record<string, any>): boolean {
  if (incoming.id) return existing.id === incoming.id;
  if (incoming.slug) return existing.slug === incoming.slug;
  if (incoming.name) return normalizedName(existing.name) === normalizedName(incoming.name);
  return Boolean(incoming.url && existing.url === incoming.url);
}

function mergePrograms(
  existingPrograms: Record<string, any>[],
  incomingPrograms: Record<string, any>[],
  nextProgramId: () => string,
): Record<string, any>[] {
  const output = structuredClone(existingPrograms);
  incomingPrograms.forEach((incoming) => {
    const patch = canonicalProgramPatch(incoming);
    const index = output.findIndex((existing) => programMatches(existing, incoming));
    if (index >= 0) {
      output[index] = mergeProvided(output[index], patch);
      if (incoming.economics_mode === "inherit-provider") delete output[index].economics;
    }
    else {
      const economicsMode = incoming.economics_mode ?? "program-specific";
      output.push(mergeProvided({
        id: nextProgramId(),
        products_services: [],
        online_ordering: null,
        fulfillment: ["unknown"],
        inventory_model: "unknown",
        upfront_cost: "unknown",
        ease_to_raise: null,
        economics_mode: economicsMode,
        economics: economicsMode === "program-specific" ? EMPTY_ECONOMICS : undefined,
        requirements: EMPTY_REQUIREMENTS,
        timing: EMPTY_TIMING,
        logistics: EMPTY_LOGISTICS,
      }, patch));
    }
  });
  return output;
}

function buildNewCandidate(record: Record<string, any>, ids: PublicationIdAllocator, actor: string, date: string) {
  const verificationLevel = ["verified", "partially-verified", "unverified"].includes(record.verification?.status)
    ? record.verification.status
    : "unverified";
  return {
    meta: {
      id: ids.provider(),
      schema_version: 2,
      created_at: date,
      created_by: actor,
      modified_at: date,
      modified_by: actor,
      deleted: false,
      deleted_at: null,
      deleted_by: null,
      deletion_reason: null,
    },
    identity: mergeProvided({ legal_name: null, aliases: [], fundraising_url: null, logo: null }, compact(record.identity ?? {})),
    classification: mergeProvided({ products_services: [] }, record.classification ?? {}),
    economics: record.economics,
    programs: mergePrograms([], record.programs ?? [], ids.program),
    geography: mergeProvided({ countries: [], states: [], regions: [], notes: null }, record.geography ?? {}),
    content: mergeProvided({ best_for: [], considerations: [] }, record.content ?? {}),
    status: {
      lifecycle: record.publication?.lifecycle ?? "active",
      first_verified_at: record.verification?.first_verified_at,
      last_verified_at: record.verification?.last_verified_at,
      next_review_at: record.publication?.next_review_at ?? null,
      inactive_since: record.publication?.inactive_since ?? null,
      inactive_reason: record.publication?.inactive_reason ?? null,
    },
    verification: {
      level: verificationLevel,
      review_status: record.verification?.review_status ?? "current",
      completeness: record.completeness ?? "unassessed",
      first_researched_at: record.verification?.first_researched_at ?? null,
      reviewed_by: record.verification?.reviewer ?? null,
      verified_by: record.verification?.verifier ?? null,
      sources: mapNewSources(record.sources, ids.source) ?? [],
    },
    provenance: {
      discovered_via: [ORIGIN_MAP[record.origin as keyof typeof ORIGIN_MAP]],
      intake_origins: [record.origin],
      legacy: { listed: false, name: null, url: null },
    },
    commercial_research: mergeProvided(EMPTY_COMMERCIAL_RESEARCH, record.commercial_research ?? {}),
    affiliation: { type: "none", disclosure_required: false },
    editorial: { featured: false },
  };
}

function buildUpdateCandidate(
  record: Record<string, any>,
  existing: ExistingProviderRecord,
  ids: PublicationIdAllocator,
  actor: string,
  date: string,
) {
  const sourcePatch = record.sources
    ? { sources: mergeSources(existing.data.verification.sources, record.sources, ids.source) }
    : undefined;
  const verificationStatus = record.verification?.status;
  const recordLevelRecheck = record.verification?.record_level_recheck === true;
  const verificationPatch = compact({
    level: recordLevelRecheck && verificationStatus && ["verified", "partially-verified", "unverified"].includes(verificationStatus)
      ? verificationStatus
      : undefined,
    review_status: record.verification?.review_status,
    completeness: record.completeness,
    first_researched_at: record.verification?.first_researched_at,
    reviewed_by: record.verification?.reviewer,
    verified_by: recordLevelRecheck ? record.verification?.verifier : undefined,
    ...sourcePatch,
  });
  const statusPatch = compact({
    lifecycle: record.publication?.lifecycle,
    first_verified_at: recordLevelRecheck ? record.verification?.first_verified_at : undefined,
    last_verified_at: recordLevelRecheck ? record.verification?.last_verified_at : undefined,
    next_review_at: record.publication?.next_review_at,
    inactive_since: record.publication?.inactive_since,
    inactive_reason: record.publication?.inactive_reason,
  });
  const patch = compact({
    meta: { modified_at: date, modified_by: actor },
    identity: compact(record.identity ?? {}),
    classification: record.classification,
    economics: record.economics,
    geography: record.geography,
    content: record.content,
    status: Object.keys(statusPatch).length ? statusPatch : undefined,
    verification: Object.keys(verificationPatch).length ? verificationPatch : undefined,
    provenance: {
      discovered_via: [...new Set([
        ...existing.data.provenance.discovered_via,
        ORIGIN_MAP[record.origin as keyof typeof ORIGIN_MAP],
      ])],
      intake_origins: [...new Set([
        ...existing.data.provenance.intake_origins,
        record.origin,
      ])],
    },
    commercial_research: ["provider-submission", "organization-submission"].includes(record.origin)
      ? undefined
      : record.commercial_research,
  });
  const candidate = mergeProvided(existing.data, patch);
  if (record.programs) candidate.programs = mergePrograms(existing.data.programs, record.programs, ids.program);
  return candidate;
}

function fieldDiff(before: unknown, after: unknown, prefix = ""): FieldDiff[] {
  if (JSON.stringify(before) === JSON.stringify(after)) return [];
  if (
    before && after && typeof before === "object" && typeof after === "object"
    && !Array.isArray(before) && !Array.isArray(after)
  ) {
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    return [...keys].flatMap((key) => fieldDiff(
      (before as Record<string, unknown>)[key],
      (after as Record<string, unknown>)[key],
      prefix ? `${prefix}.${key}` : key,
    ));
  }
  const removedArrayValue = Array.isArray(before) && Array.isArray(after)
    && before.some((value) => !after.some((candidate) => JSON.stringify(candidate) === JSON.stringify(value)));
  const destructive = after === null && before !== null && before !== undefined
    || after === undefined && before !== undefined
    || removedArrayValue;
  return [{ path: prefix, before, after, destructive }];
}

function serialize(candidate: unknown): string {
  return dump(candidate, {
    noRefs: true,
    lineWidth: 120,
    quotingType: '"',
    forceQuotes: true,
    noCompatMode: true,
  });
}

export function preparePublication(
  record: Record<string, any>,
  duplicate: DuplicateAssessment,
  existingRecords: ExistingProviderRecord[],
  options: { actor?: string; date?: string; contentDirectory?: string; idAllocator?: PublicationIdAllocator } = {},
): PublicationPreview {
  const actor = options.actor ?? "user_000001";
  const date = options.date ?? new Date().toISOString().slice(0, 10);
  const contentDirectory = options.contentDirectory ?? path.resolve("src/content/providers");
  const ids = options.idAllocator ?? createPublicationIdAllocator(existingRecords);
  const destination = duplicate.existing?.path ?? path.join(contentDirectory, `${record.identity?.slug ?? "unresolved"}.yaml`);
  const issues: ValidationIssue[] = [];

  if (duplicate.classification === "likely-duplicate") {
    issues.push({
      code: "ambiguous-duplicate",
      message: "Resolve the likely duplicate before publishing; intake never merges ambiguous matches.",
      path: "identity",
      severity: "error",
      stage: "publish",
    });
    return { destination, action: "blocked", publishReady: false, diff: [], warnings: [], issues };
  }

  if (["stale", "disputed"].includes(record.verification?.status)) {
    issues.push({
      code: "non-publishable-verification-state",
      message: `${record.verification.status} records require editorial resolution before publication.`,
      path: "verification.status",
      severity: "error",
      stage: "publish",
    });
  }

  const existing = duplicate.existing;
  const candidate = existing
    ? buildUpdateCandidate(record, existing, ids, actor, date)
    : buildNewCandidate(record, ids, actor, date);
  issues.push(...validateCanonicalCandidate(candidate));
  const diff = fieldDiff(existing?.data, candidate);
  const warnings = diff.filter((entry) => entry.destructive).map((entry) => `Destructive change proposed at ${entry.path}`);

  return {
    destination,
    action: existing ? "update" : "create",
    publishReady: !issues.some((entry) => entry.severity === "error"),
    candidate: candidate as CanonicalProvider,
    generatedContent: serialize(candidate),
    diff,
    warnings,
    issues,
  };
}

export async function writePublication(
  preview: PublicationPreview,
  record: Record<string, any>,
  options: { allowDestructive?: boolean } = {},
): Promise<void> {
  if (!record.workflow?.approved || !record.workflow?.approved_by || !record.workflow?.approved_at) {
    throw new Error("Write refused: workflow approval requires approved=true, approved_by, and approved_at.");
  }
  if (!preview.publishReady || !preview.generatedContent || preview.action === "blocked") {
    throw new Error("Write refused: the proposed record is not publish-ready.");
  }
  if (preview.warnings.length && !options.allowDestructive) {
    throw new Error("Write refused: destructive changes require --allow-destructive after review.");
  }
  await writeFile(preview.destination, preview.generatedContent, {
    encoding: "utf8",
    flag: preview.action === "create" ? "wx" : "w",
  });
}
