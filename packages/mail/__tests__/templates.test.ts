import { describe, expect, it } from "vitest";

import { mailTemplates } from "../emails";
import { getTemplate, type TemplateId } from "../lib/templates";

function render(templateId: TemplateId, extra: object = {}) {
	const { locale: _l, translations: _t, ...context } = mailTemplates[templateId].PreviewProps;
	return getTemplate({ templateId, context: { ...context, ...extra } as never, locale: "en" });
}

describe("mail templates (S19)", () => {
	it.each(Object.keys(mailTemplates) as TemplateId[])("%s renders cleanly", async (id) => {
		const { subject, html, text } = await render(id);

		expect(subject).toBeTruthy();
		expect(text).toBeTruthy();
		expect(html).toContain("data-skip-in-text"); // the inbox preview line
		expect(html).toContain("/email/logo.png");
		expect(html).toContain("mailto:admin@rionna.com");
		expect(html).not.toContain("<svg"); // Gmail and Outlook drop inline SVG
		expect(html.length).toBeLessThan(100_000); // Gmail clips longer emails
		expect(subject + html + text).not.toMatch(/—|supastarter|organization|trainer/i);
		expect(subject).not.toMatch(/[{}]/);
	});

	it.each([
		["emailVerification", "Confirm your email"],
		["changeEmail", "Approve your new email address"],
		["organizationInvitation", "You're invited to Rionna"],
		["welcomeMember", "Welcome to Rionna"],
		["notification", "New content report"],
		["newsNotification", "A golden morning on the gallops"],
	] as const)("%s has the subject %s", async (id, subject) => {
		expect((await render(id)).subject).toBe(subject);
	});

	it("tells the old address which new address was asked for", async () => {
		expect((await render("changeEmail")).text).toContain("sarah.new@example.com");
	});

	it("says the app is coming when there are no store links", async () => {
		const { html } = await render("welcomeMember", { iosUrl: null, androidUrl: null });
		expect(html).toContain("The app is launching soon.");
		expect(html).not.toContain("Download for");
	});

	it("puts the unsubscribe link in the news email's HTML and text", async () => {
		const { html, text } = await render("newsNotification");
		expect(html).toContain("/unsubscribe?token=abc123");
		expect(text).toContain("/unsubscribe?token=abc123");
	});
});
