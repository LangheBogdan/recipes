export function getClientLang() {
  if (typeof document !== "undefined" && document.documentElement?.lang) {
    return document.documentElement.lang.toLowerCase().startsWith("ro")
      ? "ro"
      : "en";
  }
  return "en";
}

const CLIENT_MESSAGES = {
  en: {
    recipeCountAll: (total) => `${total} ${total === 1 ? "recipe" : "recipes"}`,
    recipeCountFiltered: (shown, total) =>
      `Showing ${shown} of ${total} ${total === 1 ? "recipe" : "recipes"}`,
    emptyCategory: (cat) => `category ${cat}`,
    emptyTag: (tag) => `tag ${tag}`,
    emptyMatched: (parts) => `No recipes matched ${parts.join(" · ")}.`,
    emptyDefault: "No recipes matched the selected filters.",
    linkCopied: "Link copied",
    copyAddressBar: "Copy link from address bar",
    convInvalid: "Enter a positive quantity.",
    convRounded: (formatted) => `Kitchen scale rounding: ~${formatted}`,
    convExact: "Exact kitchen weight",
  },
  ro: {
    recipeCountAll: (total) => `${total} ${total === 1 ? "rețetă" : "rețete"}`,
    recipeCountFiltered: (shown, total) =>
      `Se afișează ${shown} din ${total} ${total === 1 ? "rețetă" : "rețete"}`,
    emptyCategory: (cat) => `categoria ${cat}`,
    emptyTag: (tag) => `eticheta ${tag}`,
    emptyMatched: (parts) => `Nicio rețetă nu corespunde pentru ${parts.join(" · ")}.`,
    emptyDefault: "Nicio rețetă nu corespunde filtrelor selectate.",
    linkCopied: "Link copiat",
    copyAddressBar: "Copiază linkul din bara de adrese",
    convInvalid: "Introdu o cantitate pozitivă.",
    convRounded: (formatted) => `Rotunjire cântar: ~${formatted}`,
    convExact: "Greutate exactă",
  },
};

export function getClientMessages(lang = getClientLang()) {
  return CLIENT_MESSAGES[lang] ?? CLIENT_MESSAGES.en;
}
