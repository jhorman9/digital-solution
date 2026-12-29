import assert from "node:assert/strict";
import test from "node:test";
import { date, projectDate, projectWindow } from "../src/lib/labels";

test("project days survive MySQL UTC midnight, ISO serialization and date inputs", () => {
  for (const key of ["2026-12-29", "2027-01-01", "2027-01-04", "2028-02-29"]) {
    const midnight = new Date(key + "T00:00:00Z");
    const expected = date(key + "T12:00:00Z");
    assert.equal(projectDate(midnight), expected);
    assert.equal(projectDate(midnight.toISOString()), expected);
    assert.equal(projectDate(key), expected);
  }
});

test("history timestamps still use Panama time", () => {
  assert.equal(date(new Date("2027-01-01T00:00:00Z")), projectDate("2026-12-31"));
});

test("a deadline becomes overdue at the next Panama midnight", () => {
  const due = new Date("2026-12-31");
  const before = projectWindow(new Date("2027-01-01T04:59:59Z"));
  const after = projectWindow(new Date("2027-01-01T05:00:00Z"));
  assert.ok(due >= before.today && due < before.next);
  assert.ok(due < after.today);
  assert.deepEqual(after.today, new Date("2027-01-01"));
  assert.deepEqual(after.next, new Date("2027-01-08"));
});
