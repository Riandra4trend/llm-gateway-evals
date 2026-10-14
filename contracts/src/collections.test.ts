import { describe, expect, it } from "vitest";
import { mapPresent } from "./collections";

describe("mapPresent", () => {
	it("drops both null and undefined, unlike a plain filterMap", () => {
		const sparse: ReadonlyArray<number | null | undefined> = [null, undefined, 3, 4, 5];
		expect(mapPresent(sparse, (value) => value)).toEqual([3, 4, 5]);
	});

	it("keeps falsy values that are present", () => {
		expect(mapPresent(["", "a"], (value) => value)).toEqual(["", "a"]);
		expect(mapPresent([0, 1], (value) => value)).toEqual([0, 1]);
	});
});
