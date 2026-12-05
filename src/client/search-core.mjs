const VALID_SORTS = new Set(["relevance", "newest", "title-asc", "quickest"]);

export function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenizeQuery(query) {
  const normalized = normalizeText(query);
  return normalized ? normalized.split(" ") : [];
}

function scoreToken(recipe, token) {
  const title = normalizeText(recipe.title);
  if (title.startsWith(token)) return 100;
  if (title.includes(token)) return 60;

  const category = normalizeText(recipe.category);
  const cuisine = normalizeText(recipe.cuisine);
  const variantText = `${normalizeText(recipe.variantGroupTitle)} ${normalizeText(recipe.variantLabel)}`;
  const tagText = (recipe.tags ?? [])
    .map((t) => `${normalizeText(t.name)} ${normalizeText(t.slug)}`)
    .join(" ");
  if (
    category.includes(token) ||
    cuisine.includes(token) ||
    variantText.includes(token) ||
    tagText.includes(token)
  ) {
    return 40;
  }

  const hasIngredient = (recipe.ingredients ?? []).some((item) =>
    normalizeText(item).includes(token),
  );
  if (hasIngredient) return 25;

  if (normalizeText(recipe.summary).includes(token)) return 10;

  return 0;
}

export function scoreRecipe(recipe, tokens) {
  if (!tokens || tokens.length === 0) return 1;
  let total = 0;
  for (const token of tokens) {
    const score = scoreToken(recipe, token);
    if (score === 0) return 0;
    total += score;
  }
  return total;
}

function compareNewest(a, b) {
  const dateDiff = String(b.createdAt ?? "").localeCompare(
    String(a.createdAt ?? ""),
  );
  if (dateDiff !== 0) return dateDiff;
  return String(a.title ?? "").localeCompare(String(b.title ?? ""));
}

export function filterAndSortRecipes(recipes, state = {}) {
  const tokens = tokenizeQuery(state.query ?? "");
  const category = String(state.category ?? "").trim();
  const tag = String(state.tag ?? "").trim();
  const hasQuery = tokens.length > 0;
  const requestedSort = VALID_SORTS.has(state.sort)
    ? state.sort
    : hasQuery
      ? "relevance"
      : "newest";
  const effectiveSort =
    !hasQuery && requestedSort === "relevance" ? "newest" : requestedSort;

  const matches = [];
  for (const recipe of recipes) {
    if (category && recipe.category !== category) continue;
    if (tag && !(recipe.tags ?? []).some((t) => t.slug === tag)) continue;

    const score = scoreRecipe(recipe, tokens);
    if (hasQuery && score === 0) continue;

    matches.push({ recipe, score });
  }

  matches.sort((a, b) => {
    if (effectiveSort === "relevance") {
      if (b.score !== a.score) return b.score - a.score;
      return compareNewest(a.recipe, b.recipe);
    }

    if (effectiveSort === "title-asc") {
      return String(a.recipe.title ?? "").localeCompare(
        String(b.recipe.title ?? ""),
        undefined,
        { sensitivity: "base" },
      );
    }

    if (effectiveSort === "quickest") {
      const aTime =
        typeof a.recipe.totalMinutes === "number"
          ? a.recipe.totalMinutes
          : Number.POSITIVE_INFINITY;
      const bTime =
        typeof b.recipe.totalMinutes === "number"
          ? b.recipe.totalMinutes
          : Number.POSITIVE_INFINITY;
      if (aTime !== bTime) return aTime - bTime;
      return compareNewest(a.recipe, b.recipe);
    }

    return compareNewest(a.recipe, b.recipe);
  });

  return matches.map((entry) => entry.recipe);
}

export function parseExploreParams(search) {
  const params = new URLSearchParams(search ?? "");
  const query = (params.get("q") ?? "").trim();
  const category = (params.get("category") ?? "").trim();
  const tag = (params.get("tag") ?? "").trim();
  const rawSort = (params.get("sort") ?? "").trim();
  const explicitSort = VALID_SORTS.has(rawSort) && rawSort !== "relevance";
  const sort = VALID_SORTS.has(rawSort)
    ? rawSort
    : query
      ? "relevance"
      : "newest";

  return { query, category, tag, sort, explicitSort };
}

export function buildExploreSearch(state = {}, existingSearch = "") {
  const params = new URLSearchParams(existingSearch ?? "");
  params.delete("q");
  params.delete("category");
  params.delete("tag");
  params.delete("sort");

  const query = String(state.query ?? "").trim();
  const category = String(state.category ?? "").trim();
  const tag = String(state.tag ?? "").trim();
  const sort = VALID_SORTS.has(state.sort) ? state.sort : "newest";

  if (query) params.set("q", query);
  if (category) params.set("category", category);
  if (tag) params.set("tag", tag);

  const defaultSort = query ? "relevance" : "newest";
  if (sort !== defaultSort) {
    params.set("sort", sort);
  }

  const encoded = params.toString();
  return encoded ? `?${encoded}` : "";
}
