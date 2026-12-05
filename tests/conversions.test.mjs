import test from "node:test";
import assert from "node:assert/strict";

import {
  CONVERSION_GROUPS,
  VOLUME_REFERENCE,
  convertToGrams,
  getConversionDataset,
  roundKitchenGrams,
} from "../src/client/conversions-data.mjs";
import { formatMinutes, getMessages } from "../src/i18n/index.mjs";

test("convertToGrams converts cups, tablespoons, teaspoons, sticks, oz, and lb accurately", () => {
  const flour2Cups = convertToGrams("ap-flour", 2, "cup");
  assert.equal(flour2Cups.exactGrams, 250);
  assert.equal(flour2Cups.roundedGrams, 250);

  const butterHalfCup = convertToGrams("butter", 0.5, "cup");
  assert.equal(butterHalfCup.exactGrams, 113.5);
  assert.equal(butterHalfCup.roundedGrams, 115);

  const butterStick = convertToGrams("butter", 1, "stick");
  assert.equal(butterStick.exactGrams, 113);
  assert.equal(butterStick.roundedGrams, 115);

  const liquidTbsp = convertToGrams("water-milk", 1, "tbsp");
  assert.equal(liquidTbsp.exactGrams, 15);
  assert.equal(liquidTbsp.roundedGrams, 15);

  const saltTsp = convertToGrams("salt", 1, "tsp");
  assert.equal(saltTsp.exactGrams, 6);
  assert.equal(saltTsp.roundedGrams, 6);

  const pound = convertToGrams("spinach", 1, "lb");
  assert.equal(pound.exactGrams, 453.6);
  assert.equal(pound.roundedGrams, 455);

  const ounce = convertToGrams("ap-flour", 2, "oz");
  assert.equal(ounce.exactGrams, 56.7);
  assert.equal(ounce.roundedGrams, 55);
});

test("convertToGrams returns null for invalid or non-positive amounts and unknown units/items", () => {
  assert.equal(convertToGrams("ap-flour", 0, "cup"), null);
  assert.equal(convertToGrams("ap-flour", -2, "cup"), null);
  assert.equal(convertToGrams("ap-flour", "abc", "cup"), null);
  assert.equal(convertToGrams("nonexistent", 1, "cup"), null);
  assert.equal(convertToGrams("ap-flour", 1, "gallon"), null);
});

test("roundKitchenGrams handles small, medium, and large gram weights sensibly", () => {
  assert.equal(roundKitchenGrams(0), 0);
  assert.equal(roundKitchenGrams(-5), 0);
  assert.equal(roundKitchenGrams(2.34), 2.3);
  assert.equal(roundKitchenGrams(14.6), 15);
  assert.equal(roundKitchenGrams(127), 125);
  assert.equal(roundKitchenGrams(227), 225);
});

test("CONVERSION_GROUPS covers all expected kitchen categories with unique IDs", () => {
  const ids = new Set();
  for (const group of CONVERSION_GROUPS) {
    assert.ok(group.category.length > 0);
    assert.ok(group.items.length > 0);
    for (const item of group.items) {
      assert.ok(!ids.has(item.id), `Duplicate conversion id: ${item.id}`);
      ids.add(item.id);
      assert.ok(item.gramsPerCup > 0);
    }
  }
  assert.ok(ids.size >= 30);
  assert.ok(VOLUME_REFERENCE.length >= 6);
});

test("getConversionDataset('ro') mirrors EN IDs and numeric gramsPerCup 1:1 with Romanian labels", () => {
  const en = getConversionDataset("en");
  const ro = getConversionDataset("ro");

  assert.deepEqual(
    ro.units.map((u) => u.id),
    en.units.map((u) => u.id),
  );
  assert.equal(ro.units.find((u) => u.id === "cup").label, "cană");
  assert.equal(ro.units.find((u) => u.id === "tbsp").label, "lingură");
  assert.equal(ro.units.find((u) => u.id === "tsp").label, "linguriță");

  assert.equal(ro.groups.length, en.groups.length);
  for (let i = 0; i < en.groups.length; i++) {
    assert.notEqual(ro.groups[i].category, en.groups[i].category);
    assert.equal(ro.groups[i].items.length, en.groups[i].items.length);
    for (let j = 0; j < en.groups[i].items.length; j++) {
      assert.equal(ro.groups[i].items[j].id, en.groups[i].items[j].id);
      assert.equal(
        ro.groups[i].items[j].gramsPerCup,
        en.groups[i].items[j].gramsPerCup,
      );
    }
  }
  const roFlour = ro.groups.flatMap((g) => g.items).find((i) => i.id === "ap-flour");
  assert.ok(roFlour.name.includes("Făină"));
  assert.equal(ro.volumeReference.length, en.volumeReference.length);
  assert.equal(ro.tips.length, en.tips.length);
});

test("getMessages('ro') and formatMinutes keep unified brand Recipes by LBL and localized Romanian copy", () => {
  const en = getMessages("en");
  const ro = getMessages("ro");
  assert.equal(en.brandName, "Recipes by LBL");
  assert.equal(ro.brandName, "Recipes by LBL");
  assert.equal(ro.explorePageTitle, "Recipes by LBL — Explorează rețete");
  assert.equal(ro.catalogName, "Catalog Recipes by LBL");
  assert.equal(formatMinutes(80, "en"), "1 hr 20 min");
  assert.equal(formatMinutes(80, "ro"), "1 h 20 min");
  assert.equal(formatMinutes(60, "ro"), "1 h");
  assert.equal(formatMinutes(15, "ro"), "15 min");
});
