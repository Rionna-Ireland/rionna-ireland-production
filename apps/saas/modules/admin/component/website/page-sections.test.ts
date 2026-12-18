import { marketingCopyDefaults } from "@repo/i18n";
import { describe, expect, it } from "vitest";

import { fieldLabel, humanize, layoutPage, PAGES, sectionId, sectionTitle } from "./page-sections";

describe("layoutPage", () => {
	it("puts slots in their text section and slot-only sections after their anchor", () => {
		const s = layoutPage("home", [
			"home.arrival.tagline",
			"home.hero.joinCta",
			"home.horses.title",
			"home.news.title",
		]);
		expect(s.map((x) => x.id)).toEqual([
			"home.arrival",
			"home.hero",
			"home.horses",
			"stats",
			"home.news",
		]);
		expect(s.find((x) => x.id === "home.hero")?.blocks).toEqual(["hero"]);
		expect(s.find((x) => x.id === "stats")).toMatchObject({
			keys: [],
			blocks: ["stats"],
			extra: true,
		});
	});

	it("keeps top-of-page slot sections in listed order", () => {
		const s = layoutPage("common", ["common.footer.privacy"]);
		expect(s.map((x) => x.id)).toEqual(["join", "share", "common.footer"]);
	});

	it("still shows slots when the anchor text is missing", () => {
		expect(layoutPage("about", []).map((x) => x.id)).toEqual(["people"]);
	});
});

describe("humanize", () => {
	it("reads keys as words", () => {
		expect(humanize("finalCta")).toBe("Final button text");
		expect(humanize("liveRaceData")).toBe("Live race data");
		expect(humanize("faq")).toBe("FAQ");
		expect(humanize("aria")).toBe("Screen reader labels");
	});
});

describe("page layouts", () => {
	const keys = Object.keys(marketingCopyDefaults);

	it("shows every editable key in exactly one page section", () => {
		const shown = PAGES.flatMap((p) =>
			layoutPage(
				p.id,
				keys.filter((k) => k.split(".")[0] === p.id),
			).flatMap((s) => s.keys),
		);
		expect(shown.toSorted()).toEqual(keys.toSorted());
	});

	it("gives every section and field a readable label", () => {
		for (const k of keys) {
			expect(fieldLabel(k, sectionId(k)).trim(), k).not.toBe("");
			expect(sectionTitle(sectionId(k)).trim(), k).not.toBe("");
		}
	});

	it("keeps search and sharing text last on a page", () => {
		const ids = layoutPage(
			"appPage",
			keys.filter((k) => k.startsWith("appPage.")),
		).map((s) => s.id);
		expect(ids.at(-1)).toBe("appPage.meta");
	});
});
