import crypto from "node:crypto";

const BOT_OR_AUTH_PATTERNS = [
  /cf-browser-verification/i,
  /checking your browser before accessing/i,
  /attention required!\s*\|\s*cloudflare/i,
  /g-recaptcha|h-captcha|cf-turnstile/i,
  /enable javascript and cookies to continue/i,
  /please verify you are a human/i,
];

const RELEVANT_TERM_PATTERN =
  /(\d+\s*%|\$\d[\d,.]*|platform fee|processing fee|transaction fee|profit|giveback|give-back|payout|minimum|eligib|501\(c\)|nonprofit|shipping|fulfillment|discontinued|program ended)/i;

export interface ExtractionResult {
  kind: "extracted" | "js-dependent" | "challenge-blocked";
  normalizedText: string;
  fingerprint: string | null;
  excerpt: string | null;
  hasRelevantTerms: boolean;
}

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)));
}

export function normalizeHtmlToText(html: string): string {
  // Prefer <main> or <article> when it contains meaningful content
  const mainMatch = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  const articleMatch = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);
  let target = html;
  if (mainMatch && mainMatch[1].replace(/<[^>]+>/g, " ").trim().length >= 120) {
    target = mainMatch[1];
  } else if (articleMatch && articleMatch[1].replace(/<[^>]+>/g, " ").trim().length >= 120) {
    target = articleMatch[1];
  }

  // Strip non-content blocks and boilerplate
  let cleaned = target
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|iframe|nav|header|footer|aside)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<div\b[^>]*(?:cookie|consent|gdpr|onetrust|cookiebot|banner-promo)[^>]*>[\s\S]*?<\/div>/gi, " ");

  // Strip remaining tags
  cleaned = decodeEntities(cleaned.replace(/<[^>]+>/g, " "));

  // Remove copyright year strings, dynamic timestamps, and tracking tokens
  cleaned = cleaned
    .replace(/(?:©|copyright)\s*\d{4}(?:\s*[-–]\s*\d{4})?/gi, " ")
    .replace(/\b(?:last updated|updated on|today is)\s*:?\s*[A-Za-z]+\s+\d{1,2},?\s+\d{4}/gi, " ")
    .replace(/\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?\b/g, " ")
    .replace(/\b[a-f0-9]{24,64}\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  return cleaned;
}

export function extractAndFingerprintHtml(html: string): ExtractionResult {
  if (BOT_OR_AUTH_PATTERNS.some((re) => re.test(html))) {
    return {
      kind: "challenge-blocked",
      normalizedText: "",
      fingerprint: null,
      excerpt: "Anti-bot or human verification challenge detected.",
      hasRelevantTerms: false,
    };
  }

  const normalizedText = normalizeHtmlToText(html);
  const scriptCount = (html.match(/<script\b/gi) ?? []).length;

  if (normalizedText.length < 60 && (scriptCount >= 2 || /id=["'](?:root|app|__next)["']/i.test(html))) {
    return {
      kind: "js-dependent",
      normalizedText,
      fingerprint: null,
      excerpt: "Page appears JavaScript-dependent with insufficient static text.",
      hasRelevantTerms: false,
    };
  }

  const fingerprint = crypto.createHash("sha256").update(normalizedText).digest("hex");
  const excerpt = normalizedText.slice(0, 360) || null;
  const hasRelevantTerms = RELEVANT_TERM_PATTERN.test(normalizedText);

  return {
    kind: "extracted",
    normalizedText,
    fingerprint,
    excerpt,
    hasRelevantTerms,
  };
}

export function classifyChangePriority(
  previousExcerpt: string | null,
  currentExcerpt: string | null,
  supportedPaths: readonly string[],
): "P1" | "P2" | "P3" {
  const combined = `${previousExcerpt ?? ""} ${currentExcerpt ?? ""}`;
  const touchesCriticalPaths = supportedPaths.some((p) =>
    /economics|requirements|payout|upfront|platform|processing|profit|give-back|eligib/i.test(p),
  );
  if (
    touchesCriticalPaths ||
    /(\d+\s*%|\$\d[\d,.]*|platform fee|processing fee|profit|giveback|payout|discontinued|closed|ended|501\(c\)|eligib)/i.test(
      combined,
    )
  ) {
    return "P1";
  }
  if (/shipping|fulfillment|minimum|timeline|days|weeks|lead time|order/i.test(combined)) {
    return "P2";
  }
  return "P3";
}
