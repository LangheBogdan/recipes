import test from "node:test";
import assert from "node:assert/strict";

import {
  CONVERSION_GROUPS,
  VOLUME_REFERENCE,
  convertToGrams,
  roundKitchenGrams,
} from "../src/client/conversions-data.mjs";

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
