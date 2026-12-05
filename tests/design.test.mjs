import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

test("DESIGN.md passes @google/design.md lint with 0 errors and Hearth tokens", () => {
  const md = readFileSync("DESIGN.md", "utf8");
  assert.match(md, /name:\s*"?Hearth/);
  assert.match(md, /#7D2B00/i);
  assert.match(md, /#FAF4EB/i);
  assert.match(md, /Fraunces/);
  assert.match(md, /DM Sans/);
  assert.doesNotMatch(md, /50,?000\+?\s+community/i);

  const output = execFileSync(
    "npx",
    ["designmd", "lint", "--format", "json", "DESIGN.md"],
    { encoding: "utf8" },
  );
  const report = JSON.parse(output);
  assert.equal(
    report.summary.errors,
    0,
    JSON.stringify(report.findings, null, 2),
  );
});
