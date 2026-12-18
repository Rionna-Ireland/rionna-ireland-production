import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@admin/hooks/use-admin-organization", () => ({
	useAdminOrganization: () => ({ organizationId: "org1" }),
}));
vi.mock("@config", () => ({ config: { marketingUrl: "https://rionna.test" } }));
vi.mock("@shared/lib/orpc-query-utils", () => {
	const path = (p: string[]): unknown =>
		new Proxy(
			{},
			{
				get: (_, k: string) =>
					k === "queryOptions" || k === "mutationOptions" || k === "key"
						? () => ({ queryKey: [p.join(".")] })
						: path([...p, k]),
			},
		);
	return { orpc: path([]) };
});
vi.mock("@tanstack/react-query", () => ({
	useQuery: () => ({ data: undefined }),
	useMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
	useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("next/link", () => ({
	default: ({ href, children }: { href: string; children: unknown }) => (
		<a href={href}>{children as never}</a>
	),
}));

import { websiteSchema } from "@repo/api/modules/settings/procedures/website-schema";

import { uploadedFileName, useWebsiteBlocks } from "./website-blocks";
import { atCap, CAP, fromWebsite, MAX_STATS, moveItem, toWebsitePayload } from "./website-form";

describe("website form helpers", () => {
	it("submits the whole website object", () => {
		const v = fromWebsite(undefined);
		v.hero.title = "  Hello  ";
		v.hero.smallerLine = " A racing club ";
		v.membership.priceUk = " £17.99 ";
		v.membership.annualPriceUk = "£179";
		v.stats = [
			{ value: "340+", label: "Members" },
			{ value: "", label: "blank" },
		];
		const w = toWebsitePayload(v);
		expect(w.hero?.title).toBe("Hello");
		expect(w.hero?.smallerLine).toBe("A racing club");
		expect(fromWebsite(w).hero.smallerLine).toBe("A racing club");
		expect(w.membership?.priceUk).toBe("£17.99");
		expect(fromWebsite(w).membership.annualPriceUk).toBe("£179");
		expect(w.hero?.eyebrow).toBeUndefined();
		expect(w.stats).toHaveLength(1);
		expect(w.joinMode).toBe("signup");
	});

	it("round-trips the about video and share image", () => {
		const w = {
			about: { videoUrl: "https://cdn/v.mp4" },
			shareImageUrl: "https://cdn/s.jpg",
			joinMode: "signup" as const,
		};
		const out = toWebsitePayload(fromWebsite(w));
		expect(out.about?.videoUrl).toBe("https://cdn/v.mp4");
		expect(out.shareImageUrl).toBe("https://cdn/s.jpg");
		expect(toWebsitePayload(fromWebsite(undefined)).shareImageUrl).toBeUndefined();
	});

	it("defaults join mode to signup like the site", () => {
		expect(fromWebsite(undefined).joinMode).toBe("signup");
	});

	it("caps stats at 4", () => {
		expect(MAX_STATS).toBe(4);
		expect(atCap([1, 2, 3], MAX_STATS)).toBe(false);
		expect(atCap([1, 2, 3, 4], MAX_STATS)).toBe(true);
	});

	it("moves an FAQ item up", () => {
		const faq = [{ question: "a" }, { question: "b" }];
		expect(moveItem(faq, 1, -1).map((f) => f.question)).toEqual(["b", "a"]);
		expect(moveItem(faq, 0, -1)).toBe(faq);
	});
});

describe("caps match the server schema", () => {
	const build = (n: number) => {
		const x = (max: number) => "x".repeat(max + n);
		const v = fromWebsite(undefined);
		v.hero = {
			eyebrow: x(CAP.eyebrow),
			title: x(CAP.title),
			smallerLine: x(CAP.smallerLine),
			subtitle: x(CAP.subtitle),
			imageUrl: "",
			videoUrl: "",
		};
		v.stats = [{ value: x(CAP.statValue), label: x(CAP.statLabel) }];
		v.membership = {
			price: x(CAP.membershipShort),
			interval: x(CAP.membershipShort),
			annualPrice: x(CAP.membershipShort),
			priceUk: x(CAP.membershipShort),
			annualPriceUk: x(CAP.membershipShort),
			note: x(CAP.membershipShort),
			inclusions: [x(CAP.inclusion)],
			faq: [{ question: x(CAP.question), answer: x(CAP.answer) }],
		};
		v.about = {
			storyTitle: x(CAP.storyTitle),
			photoUrl: "",
			videoUrl: "",
			founders: [
				{
					name: x(CAP.founderName),
					role: x(CAP.founderRole),
					bio: x(CAP.founderBio),
					photoUrl: "",
				},
			],
		};
		return toWebsitePayload(v);
	};

	it("accepts every field exactly at its cap", () => {
		expect(websiteSchema.safeParse(build(0)).success).toBe(true);
	});

	it("rejects over-cap text", () => {
		expect(websiteSchema.safeParse(build(1)).success).toBe(false);
	});
});

function AllBlocks() {
	const { blocks } = useWebsiteBlocks();
	return <>{Object.values(blocks)}</>;
}

describe("uploadedFileName", () => {
	it("strips the storage path and uuid prefix", () => {
		expect(
			uploadedFileName(
				"https://x.supabase.co/storage/v1/object/public/media-public/org1/website/hero/0f8fad5b-d9cb-469f-a165-70867728950e-my%20photo.jpg",
			),
		).toBe("my photo.jpg");
	});
});

describe("useWebsiteBlocks", () => {
	it("renders every website slot", () => {
		const html = renderToStaticMarkup(<AllBlocks />);
		for (const k of [
			"hero.heading",
			"horses.hint",
			"stats.add",
			"membership.price",
			"membership.addFaq",
			"about.storyTitle",
			"about.video",
			"about.addFounder",
			"share.image",
			"join.waitlist",
		]) {
			expect(html).toContain(`admin.website.${k}`);
		}
		// Empty hero + about slots preview the site's built-in placeholders.
		expect(html).toContain("/website-placeholders/temp-hero.mp4");
		expect(html).toContain("/website-placeholders/club-stable.mp4");
		expect(html).toContain("placeholderInUse");
	});
});
