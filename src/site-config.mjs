export const DEFAULT_SITE_URL = "https://langhebogdan.github.io/recipes/";
export const SITE_NAME = "Recipes by LBL";

// Optional defaults for local builds. In GitHub Actions you can also set
// Repository Variables GA_MEASUREMENT_ID and GOOGLE_SITE_VERIFICATION.
export const DEFAULT_GA_MEASUREMENT_ID = "";
export const DEFAULT_GOOGLE_SITE_VERIFICATION = "";

const GA4_ID_RE = /^G-[A-Z0-9]{4,20}$/i;

export function normalizeSiteUrl(rawUrl) {
  const value = String(rawUrl || DEFAULT_SITE_URL).trim();
  const parsed = new URL(value);
  return parsed.href.endsWith("/") ? parsed.href : `${parsed.href}/`;
}

export function normalizeGaMeasurementId(rawId) {
  const value = String(rawId || "").trim().toUpperCase();
  return GA4_ID_RE.test(value) ? value : "";
}

export function getSiteConfig(overrides = {}, env = process.env) {
  const siteUrl = normalizeSiteUrl(
    overrides.siteUrl ?? env.SITE_URL ?? DEFAULT_SITE_URL,
  );
  const gaMeasurementId = normalizeGaMeasurementId(
    overrides.gaMeasurementId ??
      env.GA_MEASUREMENT_ID ??
      DEFAULT_GA_MEASUREMENT_ID,
  );
  const googleSiteVerification = String(
    overrides.googleSiteVerification ??
      env.GOOGLE_SITE_VERIFICATION ??
      DEFAULT_GOOGLE_SITE_VERIFICATION,
  ).trim();

  return {
    siteName: overrides.siteName ?? SITE_NAME,
    siteUrl,
    gaMeasurementId,
    googleSiteVerification,
  };
}
