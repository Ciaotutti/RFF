import { test } from "node:test";
import assert from "node:assert/strict";
import {
  extractPhones,
  restoreLeadingZeroForNumericPhone,
} from "./traderImportParse";

test("restoreLeadingZeroForNumericPhone restores leading 0 on 10-digit UK mobile", () => {
  assert.equal(restoreLeadingZeroForNumericPhone("7545024631"), "07545024631");
});

test("restoreLeadingZeroForNumericPhone restores leading 0 on 10-digit UK landline starting 1 or 2", () => {
  assert.equal(restoreLeadingZeroForNumericPhone("1234567890"), "01234567890");
  assert.equal(restoreLeadingZeroForNumericPhone("2079460958"), "02079460958");
});

test("restoreLeadingZeroForNumericPhone leaves already-prefixed numbers alone", () => {
  assert.equal(restoreLeadingZeroForNumericPhone("07545024631"), "07545024631");
});

test("restoreLeadingZeroForNumericPhone leaves international + numbers alone", () => {
  assert.equal(restoreLeadingZeroForNumericPhone("+447545024631"), "+447545024631");
});

test("restoreLeadingZeroForNumericPhone leaves non-UK shapes alone", () => {
  assert.equal(restoreLeadingZeroForNumericPhone("3456789012"), "3456789012");
  assert.equal(restoreLeadingZeroForNumericPhone("754502463"), "754502463");
  assert.equal(restoreLeadingZeroForNumericPhone("75450246311"), "75450246311");
});

test("extractPhones restores leading 0 on a text-cell 10-digit UK number", () => {
  const result = extractPhones("7545024631");
  assert.equal(result.primary, "07545024631");
  assert.equal(result.needsReview, false);
});

test("extractPhones restores leading 0 on a numeric-shaped 10-digit value (post-Excel-stringify)", () => {
  const result = extractPhones("1234567890");
  assert.equal(result.primary, "01234567890");
});

test("extractPhones leaves a value already starting with 0 unchanged", () => {
  const result = extractPhones("07545024631");
  assert.equal(result.primary, "07545024631");
});

test("extractPhones leaves a + international number unchanged", () => {
  const result = extractPhones("+447545024631");
  assert.equal(result.primary, "+447545024631");
});

test("extractPhones leaves a non-UK-shaped value unchanged", () => {
  const result = extractPhones("3456789012");
  assert.equal(result.primary, "3456789012");
});

test("extractPhones restores leading 0 in each token of a multi-value cell", () => {
  const result = extractPhones("7545024631, 7999111222");
  assert.equal(result.primary, "07545024631");
  assert.deepEqual(result.extras, ["07999111222"]);
});

test("extractPhones leaves a spaced-out UK number unchanged (already valid format)", () => {
  const result = extractPhones("07912 345 678");
  assert.equal(result.primary, "07912 345 678");
});
