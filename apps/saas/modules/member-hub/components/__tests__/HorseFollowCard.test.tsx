import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
	useTranslations: () => (key: string, vars?: Record<string, unknown>) =>
		vars ? `${key}:${JSON.stringify(vars)}` : key,
}));

import { HorseFollowCard } from "../HorseFollowCard";

const horse = {
	id: "h1",
	name: "Shadowfax",
	isFollowing: true,
	status: "PRE_TRAINING" as const,
	profileLine: "Grey gelding, 6 years old",
	trainer: { id: "t1", name: "G. Byrne", location: "Kildare" },
};

const render = (props: Partial<Parameters<typeof HorseFollowCard>[0]> = {}) =>
	renderToStaticMarkup(
		<HorseFollowCard
			horse={horse}
			isNextRun={false}
			followsEnabled
			toggleDisabled={false}
			onToggle={() => {}}
			{...props}
		/>,
	);

describe("HorseFollowCard", () => {
	it("shows the app's lines: name, profile, trainer with location, status, Following", () => {
		const html = render();
		expect(html).toContain("Shadowfax");
		expect(html).toContain("Grey gelding, 6 years old");
		expect(html).toContain("G. Byrne, Kildare");
		expect(html).toContain("status.PRE_TRAINING");
		expect(html).toContain("following");
		expect(html).toContain('aria-pressed="true"');
	});

	it("shows Next run instead of the status when the horse runs next", () => {
		const html = render({ isNextRun: true });
		expect(html).toContain("nextRun");
		expect(html).not.toContain("status.PRE_TRAINING");
	});

	it("hides Follow when follows are switched off", () => {
		expect(render({ followsEnabled: false })).not.toContain("<button");
	});

	it("links the whole card to the horse page, with Follow outside the link", () => {
		const html = render({ href: "/rionna/horses/h1" });
		expect(html).toMatch(/<a[^>]*href="\/rionna\/horses\/h1"[^>]*>Shadowfax<\/a>/);
		expect(html).toMatch(/<button[^>]*class="[^"]*relative z-10/);
		// The anchor closes before the button opens: Follow isn't nested in the link.
		expect(html.indexOf("</a>")).toBeLessThan(html.indexOf("<button"));
	});

	it("renders the name as plain text without an href", () => {
		expect(render()).not.toContain("<a");
	});
});
