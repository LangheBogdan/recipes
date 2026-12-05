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

const RO_UNIT_LABELS = {
  cup: "cană",
  tbsp: "lingură",
  tsp: "linguriță",
  stick: "baton (unt)",
  oz: "oz (greutate)",
  lb: "lb (greutate)",
  fl_oz: "fl oz",
};

const RO_CATEGORY_LABELS = {
  "Flour & Dry Ingredients": "Făină și ingrediente uscate",
  "Butter & Fats": "Unt și grăsimi",
  Liquids: "Lichide",
  "Nuts & Seeds": "Nuci și semințe",
  "Cheese & Dairy": "Brânzeturi și lactate",
  "Grains & Pasta": "Cereale și paste",
  "Vegetables (Chopped)": "Legume (tocate)",
  "Spices & Seasonings": "Condimente și ierburi",
};

const RO_ITEM_LABELS = {
  "ap-flour": { name: "Făină albă universală", note: "1 lingură = 8g · 1 linguriță = 3g" },
  "bread-flour": { name: "Făină de pâine (tip 650)" },
  "whole-wheat-flour": { name: "Făină integrală" },
  "granulated-sugar": { name: "Zahăr tos" },
  "brown-sugar": { name: "Zahăr brun (tasat)" },
  "powdered-sugar": { name: "Zahăr pudră" },
  "cocoa-powder": { name: "Cacao pudră" },
  "baking-powder": { name: "Praf de copt / bicarbonat", note: "1 linguriță ≈ 5g" },
  cornstarch: { name: "Amidon de porumb", note: "1 lingură = 8g" },
  butter: { name: "Unt", note: "1 baton = 113g · 1 lingură = 14g · 1 linguriță = 5g" },
  oil: { name: "Ulei neutru / de măsline", note: "1 lingură = 14g" },
  "water-milk": { name: "Apă / lapte / smântână lichidă", note: "1 lingură = 15g · 1 linguriță = 5g" },
  honey: { name: "Miere", note: "1 lingură ≈ 21g" },
  "maple-syrup": { name: "Sirop de arțar", note: "1 lingură ≈ 20g" },
  almonds: { name: "Migdale" },
  walnuts: { name: "Nuci" },
  peanuts: { name: "Arahide" },
  "sunflower-seeds": { name: "Semințe de floarea-soarelui" },
  "sesame-seeds": { name: "Semințe de susan" },
  "chia-seeds": { name: "Semințe de chia", note: "1 lingură = 12g" },
  "shredded-cheese": { name: "Brânză rasă" },
  ricotta: { name: "Ricotta / urdă cremoasă" },
  "sour-cream": { name: "Smântână" },
  yogurt: { name: "Iaurt grecesc / simplu" },
  "cream-cheese": { name: "Cremă de brânză" },
  rice: { name: "Orez (negătit)" },
  pasta: { name: "Paste (negătite)" },
  oats: { name: "Fulgi de ovăz" },
  quinoa: { name: "Quinoa" },
  couscous: { name: "Cușcuș" },
  onion: { name: "Ceapă (tocată)" },
  carrot: { name: "Morcov (tocat)" },
  "bell-pepper": { name: "Ardei gras (tocat)" },
  tomato: { name: "Roșii (tocate)" },
  spinach: { name: "Spanac (frunze proaspete)" },
  broccoli: { name: "Buchețele de broccoli" },
  salt: { name: "Sare fină", display: "18g / lingură", note: "1 lingură = 18g · 1 linguriță = 6g" },
  pepper: { name: "Piper negru măcinat", display: "6g / lingură", note: "1 lingură = 6g · 1 linguriță = 2g" },
  "dried-herbs": { name: "Ierburi uscate", display: "3–4g / lingură", note: "1 linguriță = 1–2g" },
};

const RO_VOLUME_REFERENCE = [
  { cup: "1 cană", tbsp: "16 linguri", tsp: "48 lingurițe", ml: "240 ml" },
  { cup: "3/4 cană", tbsp: "12 linguri", tsp: "36 lingurițe", ml: "180 ml" },
  { cup: "2/3 cană", tbsp: "10,6 linguri", tsp: "32 lingurițe", ml: "160 ml" },
  { cup: "1/2 cană", tbsp: "8 linguri", tsp: "24 lingurițe", ml: "120 ml" },
  { cup: "1/3 cană", tbsp: "5,3 linguri", tsp: "16 lingurițe", ml: "80 ml" },
  { cup: "1/4 cană", tbsp: "4 linguri", tsp: "12 lingurițe", ml: "60 ml" },
  { cup: "1 lingură", tbsp: "1 lingură", tsp: "3 lingurițe", ml: "15 ml" },
  { cup: "1 linguriță", tbsp: "1/3 lingură", tsp: "1 linguriță", ml: "5 ml" },
];

const RO_KITCHEN_TIPS = [
  "Ouă: 1 ou mare ≈ 50g (albuș ≈ 30g, gălbenuș ≈ 20g).",
  "Pentru copt, rotunjește greutățile peste 25g la cel mai apropiat multiplu de 5g.",
  "Zahărul brun se măsoară tasat; făina se pune cu lingura în cană și se nivelează, nu se presează.",
];

export function getConversionDataset(lang = "en") {
  if (lang !== "ro") {
    return {
      units: UNIT_OPTIONS,
      groups: CONVERSION_GROUPS,
      volumeReference: VOLUME_REFERENCE,
      tips: KITCHEN_TIPS,
    };
  }

  return {
    units: UNIT_OPTIONS.map((unit) => ({
      ...unit,
      label: RO_UNIT_LABELS[unit.id] ?? unit.label,
    })),
    groups: CONVERSION_GROUPS.map((group) => ({
      category: RO_CATEGORY_LABELS[group.category] ?? group.category,
      items: group.items.map((item) => {
        const roItem = RO_ITEM_LABELS[item.id];
        return {
          ...item,
          name: roItem?.name ?? item.name,
          display: roItem?.display ?? item.display,
          note: roItem?.note ?? item.note,
        };
      }),
    })),
    volumeReference: RO_VOLUME_REFERENCE,
    tips: RO_KITCHEN_TIPS,
  };
}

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
