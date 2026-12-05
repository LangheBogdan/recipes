export const CONSENT_STORAGE_KEY = "lbl_analytics_consent";
const GA4_ID_RE = /^G-[A-Z0-9]{4,20}$/i;
const EMAIL_RE = /\b[^\s@]+@[^\s@]+\.[^\s@]+\b/g;

export function buildAnalyticsEventParams(params = {}, fallbackLang = "en") {
  const docLang =
    typeof document !== "undefined" && document.documentElement?.lang
      ? document.documentElement.lang.toLowerCase().startsWith("ro")
        ? "ro"
        : "en"
      : fallbackLang;
  return {
    content_language: docLang,
    ...params,
  };
}

export function isLoopbackHost(hostname) {
  const host = String(hostname || "").trim().toLowerCase();
  return (
    host === "" ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "[::1]" ||
    host === "::1" ||
    host.endsWith(".localhost")
  );
}

export function sanitizeSearchTerm(raw) {
  return String(raw || "")
    .replace(EMAIL_RE, "[redacted]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
}

export function createSearchTracker({
  onTrack,
  delayMs = 800,
  minLength = 2,
  setTimeoutFn = setTimeout,
  clearTimeoutFn = clearTimeout,
} = {}) {
  let timerId = null;
  let pending = null;
  let lastTrackedKey = "";

  function emit(payload) {
    const term = sanitizeSearchTerm(payload?.query);
    if (term.length < minLength) return false;

    const category = String(payload?.category || "");
    const tag = String(payload?.tag || "");
    const resultsCount = Number.isFinite(payload?.resultsCount)
      ? Math.max(0, Math.round(payload.resultsCount))
      : 0;
    const dedupeKey = `${term.toLowerCase()}|${category}|${tag}|${resultsCount}`;

    if (dedupeKey === lastTrackedKey) return false;
    lastTrackedKey = dedupeKey;

    if (typeof onTrack === "function") {
      onTrack({
        search_term: term,
        results_count: resultsCount,
        zero_results: resultsCount === 0,
        category_filter: category || "(all)",
        tag_filter: tag || "(all)",
      });
    }
    return true;
  }

  function cancel() {
    if (timerId !== null) {
      clearTimeoutFn(timerId);
      timerId = null;
    }
    pending = null;
  }

  function schedule(payload) {
    if (timerId !== null) {
      clearTimeoutFn(timerId);
      timerId = null;
    }
    const term = sanitizeSearchTerm(payload?.query);
    if (term.length < minLength) {
      pending = null;
      return;
    }
    pending = payload;
    timerId = setTimeoutFn(() => {
      timerId = null;
      const toSend = pending;
      pending = null;
      if (toSend) emit(toSend);
    }, delayMs);
  }

  function flush() {
    if (timerId !== null) {
      clearTimeoutFn(timerId);
      timerId = null;
    }
    if (!pending) return false;
    const toSend = pending;
    pending = null;
    return emit(toSend);
  }

  return { schedule, flush, cancel };
}

function readSavedConsent() {
  try {
    const value = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

function saveConsent(value) {
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, value);
  } catch {
    // Ignore storage failures (private browsing, quota)
  }
}

function isDebugAnalyticsEnabled() {
  try {
    return new URLSearchParams(window.location.search).get("debug_analytics") === "1";
  } catch {
    return false;
  }
}

let initialized = false;

export function trackEvent(eventName, params = {}) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") {
    return false;
  }
  window.gtag("event", eventName, buildAnalyticsEventParams(params));
  return true;
}

export function bindLanguageSwitchTracking() {
  if (typeof document === "undefined") return;
  for (const link of document.querySelectorAll("[data-lang-switch]")) {
    link.addEventListener("click", () => {
      trackEvent("switch_language", {
        from_lang: link.getAttribute("data-from-lang") || "",
        to_lang: link.getAttribute("data-to-lang") || "",
        page_type: link.getAttribute("data-page-type") || "",
      });
    });
  }
}

export function initAnalytics() {
  if (initialized || typeof document === "undefined" || typeof window === "undefined") {
    return false;
  }

  const measurementId = (document.body?.getAttribute("data-ga-id") || "").trim();
  bindLanguageSwitchTracking();
  if (!GA4_ID_RE.test(measurementId)) {
    return false;
  }

  const banner = document.querySelector("[data-consent-banner]");
  const acceptBtn = document.querySelector("[data-consent-accept]");
  const declineBtn = document.querySelector("[data-consent-decline]");
  const openBtn = document.querySelector("[data-consent-open]");

  const debugMode = isDebugAnalyticsEnabled();
  const skipNetwork = isLoopbackHost(window.location.hostname) && !debugMode;

  const savedConsent = readSavedConsent();

  function applyConsent(choice) {
    saveConsent(choice);
    if (typeof window.gtag === "function") {
      window.gtag("consent", "update", {
        analytics_storage: choice,
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
    }
    if (banner) {
      banner.hidden = true;
    }
  }

  if (acceptBtn) {
    acceptBtn.addEventListener("click", () => applyConsent("granted"));
  }
  if (declineBtn) {
    declineBtn.addEventListener("click", () => applyConsent("denied"));
  }
  if (openBtn && banner) {
    openBtn.addEventListener("click", () => {
      banner.hidden = false;
      acceptBtn?.focus();
    });
  }

  if (banner && savedConsent === null && !skipNetwork) {
    banner.hidden = false;
  }

  if (skipNetwork) {
    initialized = true;
    return false;
  }

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };

  window.gtag("consent", "default", {
    analytics_storage: savedConsent || "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    wait_for_update: 500,
  });

  window.gtag("js", new Date());
  window.gtag("config", measurementId, {
    anonymize_ip: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    ...(debugMode ? { debug_mode: true } : {}),
  });

  const script = document.createElement("script");
  script.async = true;
  script.fetchPriority = "low";
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.append(script);

  initialized = true;
  return true;
}
