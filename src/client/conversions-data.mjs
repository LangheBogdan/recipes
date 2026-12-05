/**
 * Local Culinary Measurement Conversion Table & Pure Calculator.
 * Source: Measurement Conversion Guide (grams per US cup / tablespoon / teaspoon / weight units).
 * Zero external API calls — runs 100% client-side and offline.
 */

export const UNIT_OPTIONS = [
  { id: "cup", label: "cup", cupsFactor: 1 },
  { id: "tbsp", label: "tbsp", cupsFactor: 1 / 16 },
  { id: "tsp", label: "tsp", cupsFactor: 1 / 48 },
  { id: "stick", label: "stick (butter)", gramsFixed: 113, butterOnly: true },
  { id: "oz", label: "oz (weight)", gramsFixed: 28.3495 },
  { id: "lb", label: "lb (weight)", gramsFixed: 453.592 },
  { id: "fl_oz", label: "fl oz", cupsFactor: 1 / 8 },
];

export const CONVERSION_GROUPS = [
  {
    category: "Flour & Dry Ingredients",
    items: [
      { id: "ap-flour", name: "All-purpose flour", gramsPerCup: 125, display: "120–125g", note: "1 tbsp = 8g · 1 tsp = 3g" },
      { id: "bread-flour", name: "Bread flour", gramsPerCup: 127, display: "127g" },
      { id: "whole-wheat-flour", name: "Whole wheat flour", gramsPerCup: 113, display: "113g" },
      { id: "granulated-sugar", name: "Granulated sugar", gramsPerCup: 200, display: "200g" },
      { id: "brown-sugar", name: "Brown sugar (packed)", gramsPerCup: 220, display: "220g" },
      { id: "powdered-sugar", name: "Powdered sugar", gramsPerCup: 120, display: "120g" },
      { id: "cocoa-powder", name: "Cocoa powder", gramsPerCup: 100, display: "100g" },
      { id: "baking-powder", name: "Baking powder / soda", gramsPerCup: 240, display: "240g", note: "1 tsp ≈ 5g" },
      { id: "cornstarch", name: "Cornstarch", gramsPerCup: 128, display: "128g", note: "1 tbsp = 8g" },
    ],
  },
  {
    category: "Butter & Fats",
    items: [
      { id: "butter", name: "Butter", gramsPerCup: 227, display: "227g", allowStick: true, note: "1 stick = 113g · 1 tbsp = 14g · 1 tsp = 5g" },
      { id: "oil", name: "Neutral / olive oil", gramsPerCup: 218, display: "218g", note: "1 tbsp = 14g" },
    ],
  },
  {
    category: "Liquids",
    items: [
      { id: "water-milk", name: "Water / milk / cream", gramsPerCup: 240, display: "240g", note: "1 tbsp = 15g · 1 tsp = 5g" },
      { id: "honey", name: "Honey", gramsPerCup: 340, display: "340g", note: "1 tbsp ≈ 21g" },
      { id: "maple-syrup", name: "Maple syrup", gramsPerCup: 322, display: "322g", note: "1 tbsp ≈ 20g" },
    ],
  },
  {
    category: "Nuts & Seeds",
    items: [
      { id: "almonds", name: "Almonds", gramsPerCup: 140, display: "140g" },
      { id: "walnuts", name: "Walnuts", gramsPerCup: 120, display: "120g" },
      { id: "peanuts", name: "Peanuts", gramsPerCup: 146, display: "146g" },
      { id: "sunflower-seeds", name: "Sunflower seeds", gramsPerCup: 140, display: "140g" },
      { id: "sesame-seeds", name: "Sesame seeds", gramsPerCup: 144, display: "144g" },
      { id: "chia-seeds", name: "Chia seeds", gramsPerCup: 192, display: "192g", note: "1 tbsp = 12g" },
    ],
  },
  {
    category: "Cheese & Dairy",
    items: [
      { id: "shredded-cheese", name: "Shredded cheese", gramsPerCup: 113, display: "113g" },
      { id: "ricotta", name: "Ricotta", gramsPerCup: 246, display: "246g" },
      { id: "sour-cream", name: "Sour cream", gramsPerCup: 230, display: "230g" },
      { id: "yogurt", name: "Greek / plain yogurt", gramsPerCup: 245, display: "245g" },
      { id: "cream-cheese", name: "Cream cheese", gramsPerCup: 226, display: "226g" },
    ],
  },
  {
    category: "Grains & Pasta",
    items: [
      { id: "rice", name: "Rice (uncooked)", gramsPerCup: 185, display: "185g" },
      { id: "pasta", name: "Pasta (uncooked)", gramsPerCup: 100, display: "100g" },
      { id: "oats", name: "Rolled oats", gramsPerCup: 90, display: "90g" },
      { id: "quinoa", name: "Quinoa", gramsPerCup: 170, display: "170g" },
      { id: "couscous", name: "Couscous", gramsPerCup: 173, display: "173g" },
    ],
  },
  {
    category: "Vegetables (Chopped)",
    items: [
      { id: "onion", name: "Onion (chopped)", gramsPerCup: 160, display: "160g" },
      { id: "carrot", name: "Carrot (chopped)", gramsPerCup: 128, display: "128g" },
      { id: "bell-pepper", name: "Bell pepper (chopped)", gramsPerCup: 150, display: "150g" },
      { id: "tomato", name: "Tomato (chopped)", gramsPerCup: 180, display: "180g" },
      { id: "spinach", name: "Spinach (fresh leaves)", gramsPerCup: 30, display: "30g" },
      { id: "broccoli", name: "Broccoli florets", gramsPerCup: 90, display: "90g" },
    ],
  },
  {
    category: "Spices & Seasonings",
    items: [
      { id: "salt", name: "Fine salt", gramsPerCup: 288, display: "18g / tbsp", note: "1 tbsp = 18g · 1 tsp = 6g" },
      { id: "pepper", name: "Ground black pepper", gramsPerCup: 96, display: "6g / tbsp", note: "1 tbsp = 6g · 1 tsp = 2g" },
      { id: "dried-herbs", name: "Dried herbs", gramsPerCup: 56, display: "3–4g / tbsp", note: "1 tsp = 1–2g" },
    ],
  },
];

export const VOLUME_REFERENCE = [
  { cup: "1 cup", tbsp: "16 tbsp", tsp: "48 tsp", ml: "240 ml" },
  { cup: "3/4 cup", tbsp: "12 tbsp", tsp: "36 tsp", ml: "180 ml" },
  { cup: "2/3 cup", tbsp: "10.6 tbsp", tsp: "32 tsp", ml: "160 ml" },
  { cup: "1/2 cup", tbsp: "8 tbsp", tsp: "24 tsp", ml: "120 ml" },
  { cup: "1/3 cup", tbsp: "5.3 tbsp", tsp: "16 tsp", ml: "80 ml" },
  { cup: "1/4 cup", tbsp: "4 tbsp", tsp: "12 tsp", ml: "60 ml" },
  { cup: "1 tbsp", tbsp: "1 tbsp", tsp: "3 tsp", ml: "15 ml" },
  { cup: "1 tsp", tbsp: "1/3 tbsp", tsp: "1 tsp", ml: "5 ml" },
];

export const KITCHEN_TIPS = [
  "Eggs: 1 large egg ≈ 50g (white ≈ 30g, yolk ≈ 20g).",
  "Round baking weights over 25g to the nearest 5g for practical kitchen scaling.",
  "Brown sugar is measured packed; flour is spooned and leveled, never scooped.",
];

const ITEMS_BY_ID = new Map(
  CONVERSION_GROUPS.flatMap((group) =>
    group.items.map((item) => [item.id, item]),
  ),
);

const UNITS_BY_ID = new Map(UNIT_OPTIONS.map((unit) => [unit.id, unit]));

export function roundKitchenGrams(grams) {
  if (!Number.isFinite(grams) || grams <= 0) return 0;
  if (grams < 10) return Math.round(grams * 10) / 10;
  if (grams < 25) return Math.round(grams);
  return Math.round(grams / 5) * 5;
}

export function convertToGrams(ingredientId, rawAmount, unitId) {
  const amount = Number(rawAmount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  const unit = UNITS_BY_ID.get(unitId);
  if (!unit) return null;

  if (typeof unit.gramsFixed === "number") {
    const exact = amount * unit.gramsFixed;
    return {
      exactGrams: Math.round(exact * 10) / 10,
      roundedGrams: roundKitchenGrams(exact),
      unitLabel: unit.label,
    };
  }

  const ingredient = ITEMS_BY_ID.get(ingredientId);
  if (!ingredient) return null;

  const exact = amount * unit.cupsFactor * ingredient.gramsPerCup;
  return {
    exactGrams: Math.round(exact * 10) / 10,
    roundedGrams: roundKitchenGrams(exact),
    ingredientName: ingredient.name,
    unitLabel: unit.label,
  };
}
