import { NewsUnsubscribeForm } from "@auth/components/NewsUnsubscribeForm";
import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
	const t = await getTranslations("auth.unsubscribe");

	return {
		title: t("title"),
		robots: { index: false, follow: false },
	};
}

export default async function UnsubscribePage({
	searchParams,
}: {
	searchParams: Promise<{ token?: string | string[] }>;
}) {
	const { token } = await searchParams;

	return <NewsUnsubscribeForm token={typeof token === "string" ? token : undefined} />;
}
