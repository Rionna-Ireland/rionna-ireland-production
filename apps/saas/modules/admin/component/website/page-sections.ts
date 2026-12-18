/** Marketing message namespaces, in the order admins see them, with their public path. */
export const PAGES = [
	{ id: "home", path: "/" },
	{ id: "about", path: "/about" },
	{ id: "membership", path: "/membership" },
	{ id: "appPage", path: "/app" },
	{ id: "news", path: "/news" },
	{ id: "events", path: "/events" },
	{ id: "waitlist", path: "/waitlist" },
	{ id: "contact", path: "/contact" },
	{ id: "common", path: "/" },
	{ id: "legal", path: "/legal/terms", advanced: true },
	{ id: "notFound", path: undefined, advanced: true },
	{ id: "preview", path: undefined, advanced: true },
] as const;

export type PageId = (typeof PAGES)[number]["id"];

/** "liveRaceData" / "plan features" → "Live race data" / "Plan features". */
export function humanize(path: string): string {
	const words = path
		.replace(/([a-z0-9])([A-Z])/g, "$1 $2")
		.replace(/[._-]+/g, " ")
		.trim()
		.toLowerCase()
		.replace(/\bcta\b/g, "button text")
		.replace(/\btitle\b/g, "heading")
		.replace(/\bbody\b/g, "text")
		.replace(/\baria\b/g, "screen reader labels");
	return (words.charAt(0).toUpperCase() + words.slice(1)).replace(/\bfaq\b/gi, "FAQ");
}

/** Section names as they read on the real page. Anything missing falls back to humanize. */
const SECTION_TITLES: Record<string, string> = {
	"home.arrival": "Opening animation",
	"home.hero": "Top of the page: heading, photo and video",
	"home.horses": "Featured horses",
	"home.features": "What members get",
	"home.news": "Latest news strip",
	"home.aboutTeaser": "About us teaser",
	"home.finalCta": "Closing sign-up banner",
	"about.values": "Our values",
	"about.chapters": "Story chapter names",
	"about.close": "Closing banner",
	"membership.plan": "Price and what's included",
	"membership.faq": "Questions and answers",
	"waitlist.form": "Sign-up form",
	"waitlist.success": "Thank-you message",
	"waitlist.unsubscribe": "Unsubscribe page",
	"contact.form": "Contact form",
	"appPage.hero": "Top of the page",
	"appPage.badges": "App Store and Google Play buttons",
	"appPage.features": "Feature highlights",
	"appPage.screens": "Screenshot descriptions",
	"appPage.closing": "Closing banner",
	"common.consent": "Cookie banner",
	"common.footer": "Footer",
	"common.menu": "Menu",
	"common.aria": "Screen reader labels",
	"common.tableOfContents": "Contents list on legal pages",
	"common.colorMode": "Light and dark mode names",
};

/** Plain-English field names where the code key is not enough. Keyed by the full message key. */
const FIELD_LABELS: Record<string, string> = {
	"about.fallbackBeats": "Backup text for the short story lines",
	"about.fallbackAbout": "Backup text for the story",
	"about.storyLabel": "Label above the story",
	"about.peopleLabel": "Label above the people",
	"about.cta": "Sign-up button text",
	"about.caption": "Photo caption",
	"news.empty": "Message when there is no news",
	"events.empty": "Message when there are no events",
	"events.membersOnly": "Message on members' events",
	"news.heading": "Page heading",
	"news.byline": "Written by line",
	"news.read": "Read more link",
	"news.share": "Share button text",
	"news.appCta": "App promotion text",
	"news.excerpt": "Article summary text",
	"events.rsvpNote": "RSVP note",
	"legal.toc": "Contents list heading",
	"notFound.code": "Error number",
	"home.hero.smallerLine": "Smaller line under the heading",
	"home.hero.membersNote": "Text before the sign in link",
	"home.hero.signInLink": "Sign in link text",
	"home.aboutTeaser.more": "Link text",
	"home.finalCta.more": "Link to the full list",
	"waitlist.form.honeypot": "Hidden spam-trap label",
	"waitlist.unsubscribe.meta.title": "Browser tab title",
	"membership.plan.currencyLegend": "Currency switch label",
	"membership.plan.eur": "Euro button text",
	"membership.plan.gbp": "Pound button text",
	"common.menu.theApp": "App link in the menu",
	"common.menu.app": "App link in the footer",
	"common.aria.menu": "Menu button",
	"common.aria.language": "Language picker",
	"appPage.hero.smallerLine": "Smaller line under the heading",
	"appPage.closing.smallerLine": "Smaller line under the heading",
	"contact.hello": "Greeting",
	"home.horses.ctaMembership": "Membership button text",
	"home.news.viewAll": "View all link text",
	"appPage.badges.ios": "App Store badge text",
	"appPage.badges.android": "Google Play badge text",
	"appPage.badges.comingSoon": "Coming soon badge text",
	"contact.form.notifications.error": "Message when sending fails",
	"contact.form.notifications.success": "Message when sending works",
	"waitlist.unsubscribe.missingToken": "Message when the link is incomplete",
	"waitlist.unsubscribe.error": "Message when something goes wrong",
	"waitlist.unsubscribe.confirm": "Confirm button text",
	"waitlist.unsubscribe.rejoin": "Rejoin link text",
	"waitlist.form.submit": "Button text",
	"contact.form.submit": "Button text",
	"preview.submit": "Button text",
	"preview.error": "Message when the password is wrong",
};

/** The section a page starts with open: its first, or on Home the main heading. */
export const startsOpen = (id: string, index: number) =>
	id.startsWith("home.") ? id === "home.hero" : index === 0;

/** Search results and sharing text, rarely needed: shown last and marked. */
export const isAdvancedSection = (id: string) => id.endsWith(".meta") || id === "common.aria";

export function sectionTitle(id: string): string {
	if (id.endsWith(".meta")) return "Search results and link previews";
	return SECTION_TITLES[id] ?? humanize(id.split(".").pop() ?? id);
}

/** `key` is the full message key; `sectionId` is the section it sits in. */
export function fieldLabel(key: string, sectionId: string): string {
	if (FIELD_LABELS[key]) return FIELD_LABELS[key];
	const leaf = key.slice(sectionId.length + 1);
	if (leaf.startsWith("errors."))
		return `Error message: ${humanize(leaf.slice(7))
			.toLowerCase()
			.replace(/^errors /, "")}`;
	if (sectionId.endsWith(".meta"))
		return leaf === "title" ? "Title in search results" : "Description in search results";
	return humanize(leaf || key.split(".").pop()!);
}

/** The section a key belongs to: its first two segments (`home.features`), or its page. */
export function sectionId(key: string): string {
	const parts = key.split(".");
	return parts.length > 2 ? parts.slice(0, 2).join(".") : parts[0];
}

/** Groups keys by their first two segments (`home.features`), keeping file order. */
export function groupCopy(keys: string[]): { id: string; keys: string[] }[] {
	const groups = new Map<string, string[]>();
	for (const key of keys) {
		const id = sectionId(key);
		groups.set(id, [...(groups.get(id) ?? []), key]);
	}
	return [...groups].map(([id, keys]) => ({ id, keys }));
}

/** Website slots shown inside the text section they belong to on the page. */
const INLINE_BLOCKS: Record<string, string[]> = {
	"home.hero": ["hero"],
	"home.horses": ["horses"],
	"membership.plan": ["plan"],
	"membership.faq": ["faq"],
	about: ["aboutStory"],
};

/** Slots with no text of their own get a section, placed after `after` (or at the top). */
const EXTRA_SECTIONS: { page: PageId; id: string; blocks: string[]; after?: string }[] = [
	{ page: "home", id: "stats", blocks: ["stats"], after: "home.horses" },
	{ page: "about", id: "people", blocks: ["founders"], after: "about.chapters" },
	{ page: "common", id: "join", blocks: ["joinMode"] },
	{ page: "common", id: "share", blocks: ["share"] },
];

export interface PageSection {
	id: string;
	keys: string[];
	blocks: string[];
	/** Extra sections have no text keys; their title comes from admin.pageCopy.sections. */
	extra?: boolean;
}

/** A page's sections in order: text groups with their slots, plus slot-only sections. */
export function layoutPage(page: PageId, keys: string[]): PageSection[] {
	const sections: PageSection[] = groupCopy(keys).map((g) => ({
		...g,
		blocks: INLINE_BLOCKS[g.id] ?? [],
	}));
	let top = 0;
	for (const extra of EXTRA_SECTIONS.filter((e) => e.page === page)) {
		const after = extra.after ? sections.findIndex((s) => s.id === extra.after) : -1;
		const at = after >= 0 ? after + 1 : top++;
		sections.splice(at, 0, { id: extra.id, keys: [], blocks: extra.blocks, extra: true });
	}
	// Search and sharing text sits last, as it does not appear on the page itself.
	return [
		...sections.filter((x) => !isAdvancedSection(x.id)),
		...sections.filter((x) => isAdvancedSection(x.id)),
	];
}
