import { en } from "./en.mjs";
import { ro } from "./ro.mjs";

const LOCALES = { en, ro };

export function getMessages(lang = "en") {
  return LOCALES[lang] ?? en;
}

export function formatMinutes(minutes, lang = "en") {
  if (minutes === null || minutes === undefined) return null;
  if (minutes === 0) return "0 min";
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const hrUnit = lang === "ro" ? "h" : "hr";
  return mins === 0 ? `${hrs} ${hrUnit}` : `${hrs} ${hrUnit} ${mins} min`;
}
