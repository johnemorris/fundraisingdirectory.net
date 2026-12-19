export type MonitoringClassification =
  | "baseline-established"
  | "unchanged"
  | "potential-content-change"
  | "redirected"
  | "temporarily-inaccessible"
  | "broken-source"
  | "manual-review-required"
  | "unsupported-content-format";

export type ReviewPriority = "P1" | "P2" | "P3";
export type ResolutionStatus = "open" | "resolved";
export type BaselineStatus =
  | "first-run"
  | "ok"
  | "recovered-from-backup"
  | "unrecoverable-baseline-loss";

export interface SourceProviderRef {
  providerSlug: string;
  providerName: string;
  programNames: string[];
  sourceId: string;
  sourceType: string;
  checkedAt: string;
  lastVerifiedAt: string;
  supportedPaths: string[];
}

export interface DiscoveredSource {
  url: string;
  refs: SourceProviderRef[];
}

export interface PersistedSourceState {
  url: string;
  fingerprint: string | null;
  etag: string | null;
  lastModified: string | null;
  lastCheckedAt: string;
  lastSuccessAt: string | null;
  lastChangedAt: string | null;
  lastStatus: MonitoringClassification;
  httpStatus: number | null;
  finalUrl: string | null;
  consecutiveFailures: number;
  excerpt: string | null;
}

export interface MonitoringStateFile {
  schemaVersion: 1;
  initializedAt: string;
  lastRunAt: string | null;
  sources: Record<string, PersistedSourceState>;
}

export interface ManualReviewItem {
  id: string;
  providerSlug: string;
  providerName: string;
  programNames: string[];
  sourceUrl: string;
  affectedAttributes: string[];
  reason: string;
  classification: MonitoringClassification;
  previousObservation: string | null;
  currentObservation: string;
  lastSuccessfulCheckAt: string | null;
  lastFactualVerificationAt: string;
  recommendedAction: string;
  priority: ReviewPriority;
  firstDetectedAt: string;
  mostRecentDetectedAt: string;
  resolutionStatus: ResolutionStatus;
  resolutionNote?: string | null;
  resolvedAt?: string | null;
}

export interface ManualReviewQueueFile {
  schemaVersion: 1;
  updatedAt: string;
  items: ManualReviewItem[];
}

export interface WeeklyMaintenanceReport {
  generatedAt: string;
  durationMs: number;
  firstRun: boolean;
  baselineStatus: BaselineStatus;
  baselineRecoveryNote: string | null;
  activeProvidersCovered: number;
  fundraisingProgramsCovered: number;
  uniqueSourceUrlsDiscovered: number;
  sourcesChecked: number;
  countsByClassification: Record<MonitoringClassification, number>;
  outstandingReviewItems: number;
  newlyDetectedReviewItems: number;
  resolvedReviewItems: number;
  countsByPriority: Record<ReviewPriority, number>;
  providersLackingMonitorableSources: Array<{ slug: string; name: string }>;
  recommendedActions: string[];
}
