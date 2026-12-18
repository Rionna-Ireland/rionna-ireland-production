import { websiteSchema } from "@repo/api/modules/settings/procedures/website-schema";
import { websiteCopyDefaults } from "@repo/i18n";
import { describe, expect, it } from "vitest";

import { changedBlocks, fromWebsite, toWebsitePayload } from "./website-form";

describe("changedBlocks", () => {
	it("names only the block that changed", () => {
		const saved = fromWebsite({ membership: { price: "€19.99" } });
		expect(changedBlocks(saved, structuredClone(saved))).toEqual([]);

		const price = structuredClone(saved);
		price.membership.price = "€25";
		expect(changedBlocks(saved, price)).toEqual(["plan"]);

		const faq = structuredClone(saved);
		faq.membership.faq.push({ question: "Q", answer: "A" });
		expect(changedBlocks(saved, faq)).toEqual(["faq"]);
	});
});

describe("built-in text", () => {
	it("is shown for empty slots and not stored until edited", () => {
		const v = fromWebsite(undefined);
		expect(v.hero.title).toBe(websiteCopyDefaults.hero.title);
		expect(v.membership.faq).toEqual(websiteCopyDefaults.membership.faq);
		expect(toWebsitePayload(v)).toEqual({ joinMode: "signup" });
	});

	it("keeps the built-in questions when one is added", () => {
		const v = fromWebsite(undefined);
		v.membership.faq = [...v.membership.faq, { question: "New?", answer: "Yes." }];
		const saved = toWebsitePayload(v);
		expect(saved.membership?.faq).toHaveLength(websiteCopyDefaults.membership.faq.length + 1);
		expect(saved.membership?.price).toBeUndefined();
	});

	it("fits the server limits, so any edit next to it can be saved", () => {
		expect(websiteSchema.safeParse(websiteCopyDefaults).error?.issues).toBeUndefined();
	});
});
