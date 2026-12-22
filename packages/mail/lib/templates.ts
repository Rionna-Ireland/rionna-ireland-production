import { render } from "@react-email/render";
import { createTranslator } from "use-intl/core";

import type { Locale } from "../config";
import { mailTemplates } from "../emails";
import { getMessagesForLocale } from "./i18n";

export async function getTemplate<T extends TemplateId>({
	templateId,
	context,
	locale,
}: {
	templateId: T;
	context: Omit<Parameters<(typeof mailTemplates)[T]>[0], "locale" | "translations">;
	locale: Locale;
}) {
	const template = mailTemplates[templateId];
	const translations = await getMessagesForLocale(locale);

	const email = template({
		...(context as any),
		locale,
		translations,
	});

	const t = createTranslator({
		locale,
		messages: translations[templateId] as { subject: string },
	});
	const subject = t("subject", context as Record<string, string>);

	const html = await render(email);
	const text = await render(email, {
		plainText: true,
		htmlToTextOptions: { selectors: [{ selector: "h1", options: { uppercase: false } }] },
	});
	return { html, text, subject };
}

export type TemplateId = keyof typeof mailTemplates;
