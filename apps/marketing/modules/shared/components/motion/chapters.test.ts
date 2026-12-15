import { describe, expect, it } from "vitest";

import { chapterNumbering } from "./chapters";

describe("chapterNumbering", () => {
	it("numbers five chapters with founders", () => {
		const c = chapterNumbering(true);
		expect(c.map((x) => x.index)).toEqual([1, 2, 3, 4, 5]);
		expect(c.map((x) => x.id)).toContain("people");
	});
	it("closes up without founders", () => {
		const c = chapterNumbering(false);
		expect(c.map((x) => x.index)).toEqual([1, 2, 3, 4]);
		expect(c.find((x) => x.id === "people")).toBeUndefined();
		expect(c.at(-1)).toMatchObject({ id: "believe", index: 4 });
	});
});
