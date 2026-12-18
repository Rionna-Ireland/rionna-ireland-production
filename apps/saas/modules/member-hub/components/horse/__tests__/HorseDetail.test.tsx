import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
	useTranslations: () => (key: string, vars?: Record<string, unknown>) =>
		vars ? `${key}:${JSON.stringify(vars)}` : key,
}));
vi.mock("@tanstack/react-query", () => ({
	useQueryClient: () => ({ invalidateQueries: vi.fn() }),
	useMutation: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock("@shared/lib/orpc-query-utils", () => ({
	orpc: {
		horses: {
			list: { key: () => ["list"] },
			follow: { mutationOptions: (o: unknown) => o },
			unfollow: { mutationOptions: (o: unknown) => o },
		},
		circle: { getMemberFeed: { key: () => ["feed"] } },
	},
}));
vi.mock("@repo/ui/components/toast", () => ({ toastError: vi.fn() }));

import { buildHorseDetail } from "../horse-detail-logic";
import { HorseDetail } from "../HorseDetail";

const empty = buildHorseDetail(
	{
		id: "h1",
		name: "Shadowfax",
		status: "IN_TRAINING",
		inviteOnly: false,
		isFollowing: true,
		photos: [],
		profileLine: null,
	},
	[],
);

const render = (horse = empty, followsEnabled = true) =>
	renderToStaticMarkup(
		<HorseDetail
			horse={horse}
			organizationId="org-1"
			homeHref="/rionna"
			followsEnabled={followsEnabled}
		/>,
	);

describe("HorseDetail", () => {
	it("shows the hero, back link and app nudge, and hides every empty section", () => {
		const html = render();
		expect(html).toContain("Shadowfax");
		expect(html).toContain('href="/rionna"');
		expect(html).toContain("appNudge");
		expect(html).toContain('aria-pressed="true"');
		expect(html).not.toContain("data-section");
	});

	it("shows each section when it has content", () => {
		const html = render({
			...empty,
			story: "A long story",
			results: [{ id: "r1", race: "Naas, 6f", position: "3rd", outcome: null, field: 11, date: "21 June" }],
			updates: [
				{
					id: "u1",
					type: "wellbeing",
					title: "Sound",
					bodyText: "All good",
					date: "5 July",
				},
			],
			wellbeingUpdates: [{ id: "u1", title: "Sound", date: "5 July" }],
		});
		for (const s of ["story", "racing", "updates", "wellbeing"]) {
			expect(html).toContain(`data-section="${s}"`);
		}
		expect(html).toContain("resultOfField");
		expect(html).toContain('href="#update-u1"');
		expect(html).toContain('id="update-u1"');
	});

	it("shows the wellbeing section for a retirement plan alone", () => {
		const html = render({ ...empty, retirementPlan: "Retire to stud" });
		expect(html).toContain('data-section="wellbeing"');
		expect(html).toContain("retirementPlan");
	});

	it("says why a result has no position", () => {
		const html = render({
			...empty,
			results: [
				{
					id: "r1",
					race: "Thurles, 2m6f",
					position: null,
					outcome: "pulled up",
					field: 16,
					date: "3 December",
				},
			],
		});
		expect(html).toContain("Thurles, 2m6f, pulled up");
	});

	it("hides Follow when follows are switched off", () => {
		expect(render(empty, false)).not.toContain("<button");
	});
});
