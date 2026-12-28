import { expect, it } from "vitest";

import { alignToSamples } from "../src/time/buckets";

const DAY = 86_400_000;
const HOUR = 3_600_000;
const grid = [0, 1, 2, 3].map((day) => day * DAY);

it("keeps the grid when the samples lie on it", () => {
  expect(alignToSamples(grid, [0, DAY], "day")).toBe(grid);
});

it.each([6, -6, 9])("moves the grid onto a server %i hours away", (hours) => {
  const shifted = grid.map((time) => time + hours * HOUR);
  expect(alignToSamples(grid, shifted, "day")).toEqual(shifted);
});

it("keeps a day without a sample as a gap in the same rhythm", () => {
  const shift = 6 * HOUR;
  expect(alignToSamples(grid, [shift, 2 * DAY + shift], "day")).toEqual(
    grid.map((time) => time + shift)
  );
});

it("does not touch hours", () => {
  expect(alignToSamples([0, HOUR], [1, HOUR + 1], "hour")).toEqual([0, HOUR]);
});

it("never moves a day that was delivered as it is", () => {
  const near = 2 * DAY - 7 * HOUR;
  expect(alignToSamples(grid, [0, DAY, near, 2 * DAY, 3 * DAY], "day")).toEqual(grid);
});
