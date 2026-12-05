import test from "node:test";
import assert from "node:assert/strict";

import {
  normalizeText,
  tokenizeQuery,
  scoreRecipe,
  filterAndSortRecipes,
  parseExploreParams,
  buildExploreSearch,
} from "../src/client/search-core.mjs";

const FIXTURES = [
  {
    slug: "pancakes",
    title: "Pancakes",
    summary: "Classic fluffy golden pancakes for a warm breakfast or brunch.",
    category: "Breakfast",
    cuisine: null,
    prepMinutes: 10,
    cookMinutes: 15,
    totalMinutes: 25,
    servings: "4 servings",
    calories: null,
    tags: [
      { slug: "quick-and-easy", name: "Quick & Easy" },
      { slug: "sweet", name: "Sweet" },
    ],
    ingredients: [
      "250g Type-45 flour.",
      "300ml low-fat (semi-skimmed) milk.",
      "3 eggs.",
    ],
    createdAt: "2026-11-10 09:00:00",
  },
  {
    slug: "honey-glazed-chicken-thighs",
    title: "Honey Glazed Chicken Thighs",
    summary: "Crispy roasted chicken glazed with honey, citrus, pistachios, and feta.",
    category: "Dinner",
    cuisine: "Mediterranean",
    prepMinutes: 15,
    cookMinutes: 55,
    totalMinutes: 70,
    servings: "4 servings",
    calories: null,
    tags: [
      { slug: "roasted", name: "Roasted" },
      { slug: "savory", name: "Savory" },
    ],
    ingredients: [
      "1 kg mixed chicken thighs & drumsticks, skin on, bone in.",
      "two oranges.",
      "two tablespoons of runny honey.",
      "20 g shelled unsalted pistachios.",
    ],
    createdAt: "2026-11-12 18:00:00",
  },
  {
    slug: "blueberry-lime-mint-fizz",
    title: "Blueberry Lime Mint Fizz",
    summary: "Sparkling muddled blueberry, lime, and fresh mint refresher.",
    category: "Drinks",
    cuisine: null,
    prepMinutes: 5,
    cookMinutes: 0,
    totalMinutes: 5,
    servings: "2 glasses",
    calories: null,
    tags: [
      { slug: "quick-and-easy", name: "Quick & Easy" },
      { slug: "refreshing", name: "Refreshing" },
      { slug: "no-cook", name: "No-Cook" },
    ],
    ingredients: [
      "1/4 cup blueberries.",
      "8 to 10 fresh mint leaves.",
      "2 to 3 teaspoons fresh lime juice.",
    ],
    createdAt: "2026-11-14 14:00:00",
  },
];

test("normalizes diacritics, case, and punctuation safely", () => {
  assert.equal(normalizeText("  Lămâie & Mentă  "), "lamaie & menta");
  assert.deepEqual(tokenizeQuery("  Orange   Honey "), ["orange", "honey"]);

  const punctuationRes = filterAndSortRecipes(FIXTURES, {
    query: "1/4 (semi-skimmed) + * ?",
  });
  assert.deepEqual(punctuationRes, []);

  const semiSkimmed = filterAndSortRecipes(FIXTURES, {
    query: "(semi-skimmed)",
  });
  assert.deepEqual(
    semiSkimmed.map((r) => r.slug),
    ["pancakes"],
  );

  const pistachio = filterAndSortRecipes(FIXTURES, { query: "pistachios" });
  assert.deepEqual(
    pistachio.map((r) => r.slug),
    ["honey-glazed-chicken-thighs"],
  );

  const multiToken = filterAndSortRecipes(FIXTURES, { query: "orange honey" });
  assert.deepEqual(
    multiToken.map((r) => r.slug),
    ["honey-glazed-chicken-thighs"],
  );
});

test("normalizes Romanian diacritics (comma-below and cedilla) for ASCII search queries", () => {
  assert.equal(
    normalizeText("Gogoși pufoase cu făină, lămâie și țelină — şţâî"),
    "gogosi pufoase cu faina, lamaie si telina — stai",
  );

  const roFixtures = [
    {
      slug: "gogosi-pufoase-cu-lapte-oua-si-lamaie",
      title: "Gogoși pufoase cu lapte, ouă și lămâie",
      summary: "Gogoși tradiționale românești cu coajă de lămâie.",
      category: "Deserturi",
      cuisine: "Românească",
      totalMinutes: 60,
      tags: [{ slug: "dulce", name: "Dulce" }],
      ingredients: ["500 g făină albă", "Coaja de la 1 lămâie"],
      createdAt: "2026-12-05 10:00:00",
    },
    {
      slug: "friganele",
      title: "Frigănele",
      summary: "Felii de pâine înmuiate în ou și lapte.",
      category: "Mic dejun",
      cuisine: "Românească",
      totalMinutes: 15,
      tags: [{ slug: "rapid-si-usor", name: "Rapid și ușor" }],
      ingredients: ["6 felii pâine", "3 ouă"],
      createdAt: "2026-12-05 10:00:00",
    },
  ];

  assert.deepEqual(
    filterAndSortRecipes(roFixtures, { query: "gogosi faina" }).map((r) => r.slug),
    ["gogosi-pufoase-cu-lapte-oua-si-lamaie"],
  );
  assert.deepEqual(
    filterAndSortRecipes(roFixtures, { query: "friganele paine" }).map((r) => r.slug),
    ["friganele"],
  );
});

test("ranks matches by priority (title prefix > title substring > tag/category > ingredient > summary)", () => {
  const rankFixtures = [
    {
      slug: "summary-hit",
      title: "Cold Drink",
      summary: "Served with a squeeze of lime.",
      category: "Drinks",
      cuisine: null,
      totalMinutes: 5,
      tags: [],
      ingredients: ["water"],
      createdAt: "2026-11-15 10:00:00",
    },
    {
      slug: "ingredient-hit",
      title: "Green Salad",
      summary: "Fresh crunchy greens.",
      category: "Lunch",
      cuisine: null,
      totalMinutes: 10,
      tags: [],
      ingredients: ["1 fresh lime"],
      createdAt: "2026-11-15 10:00:00",
    },
    {
      slug: "tag-hit",
      title: "Citrus Bowl",
      summary: "Bright flavors.",
      category: "Lunch",
      cuisine: null,
      totalMinutes: 10,
      tags: [{ slug: "lime", name: "Lime" }],
      ingredients: ["rice"],
      createdAt: "2026-11-15 10:00:00",
    },
    {
      slug: "title-substring-hit",
      title: "Blueberry Lime Fizz",
      summary: "Refreshing drink.",
      category: "Drinks",
      cuisine: null,
      totalMinutes: 5,
      tags: [],
      ingredients: ["berries"],
      createdAt: "2026-11-15 10:00:00",
    },
    {
      slug: "title-prefix-hit",
      title: "Lime Tart",
      summary: "Crisp pastry.",
      category: "Dessert",
      cuisine: null,
      totalMinutes: 30,
      tags: [],
      ingredients: ["flour"],
      createdAt: "2026-11-15 10:00:00",
    },
  ];

  const tokens = tokenizeQuery("lime");
  assert.ok(
    scoreRecipe(rankFixtures[4], tokens) > scoreRecipe(rankFixtures[3], tokens),
  );
  assert.ok(
    scoreRecipe(rankFixtures[3], tokens) > scoreRecipe(rankFixtures[2], tokens),
  );
  assert.ok(
    scoreRecipe(rankFixtures[2], tokens) > scoreRecipe(rankFixtures[1], tokens),
  );
  assert.ok(
    scoreRecipe(rankFixtures[1], tokens) > scoreRecipe(rankFixtures[0], tokens),
  );

  const ordered = filterAndSortRecipes(rankFixtures, {
    query: "lime",
    sort: "relevance",
  });
  assert.deepEqual(
    ordered.map((r) => r.slug),
    [
      "title-prefix-hit",
      "title-substring-hit",
      "tag-hit",
      "ingredient-hit",
      "summary-hit",
    ],
  );
});

test("composes category select, single-select tag chip, and search query", () => {
  const result = filterAndSortRecipes(FIXTURES, {
    category: "Drinks",
    tag: "quick-and-easy",
    query: "mint",
    sort: "relevance",
  });
  assert.deepEqual(
    result.map((r) => r.slug),
    ["blueberry-lime-mint-fizz"],
  );

  const empty = filterAndSortRecipes(FIXTURES, {
    category: "Breakfast",
    tag: "refreshing",
  });
  assert.deepEqual(empty, []);
});

test("honors relevance vs explicit sort precedence and puts null totalMinutes last in quickest", () => {
  const withUntimed = [
    ...FIXTURES,
    {
      slug: "mystery-lime-sauce",
      title: "Lime Sauce",
      summary: "Quick dressing.",
      category: "Drinks",
      cuisine: null,
      prepMinutes: null,
      cookMinutes: null,
      totalMinutes: null,
      servings: null,
      calories: null,
      tags: [],
      ingredients: ["lime"],
      createdAt: "2026-11-16 10:00:00",
    },
  ];

  const byRelevance = filterAndSortRecipes(withUntimed, {
    query: "lime",
    sort: "relevance",
  });
  assert.deepEqual(
    byRelevance.map((r) => r.slug),
    ["mystery-lime-sauce", "blueberry-lime-mint-fizz"],
  );

  const byQuickest = filterAndSortRecipes(withUntimed, {
    query: "lime",
    sort: "quickest",
  });
  assert.deepEqual(
    byQuickest.map((r) => r.slug),
    ["blueberry-lime-mint-fizz", "mystery-lime-sauce"],
  );

  const allQuickest = filterAndSortRecipes(withUntimed, { sort: "quickest" });
  assert.deepEqual(
    allQuickest.map((r) => r.slug),
    [
      "blueberry-lime-mint-fizz",
      "pancakes",
      "honey-glazed-chicken-thighs",
      "mystery-lime-sauce",
    ],
  );
});

test("URL params round-trip preserves filters and omits defaults", () => {
  assert.equal(
    buildExploreSearch({ query: "", category: "", tag: "", sort: "newest" }),
    "",
  );
  assert.equal(
    buildExploreSearch({
      query: "lime",
      category: "",
      tag: "",
      sort: "relevance",
      explicitSort: false,
    }),
    "?q=lime",
  );

  const qs = buildExploreSearch({
    query: "chicken",
    category: "Dinner",
    tag: "roasted",
    sort: "quickest",
    explicitSort: true,
  });
  assert.equal(qs, "?q=chicken&category=Dinner&tag=roasted&sort=quickest");

  const parsed = parseExploreParams(qs);
  assert.deepEqual(parsed, {
    query: "chicken",
    category: "Dinner",
    tag: "roasted",
    sort: "quickest",
    explicitSort: true,
  });

  const parsedQueryOnly = parseExploreParams("?q=mint");
  assert.deepEqual(parsedQueryOnly, {
    query: "mint",
    category: "",
    tag: "",
    sort: "relevance",
    explicitSort: false,
  });

  // Preserve non-explore parameters (e.g. UTM campaign tags)
  const withUtm = buildExploreSearch(
    { query: "spinach", category: "", tag: "", sort: "relevance" },
    "?utm_source=google&utm_medium=organic&q=old",
  );
  assert.equal(withUtm, "?utm_source=google&utm_medium=organic&q=spinach");
});
