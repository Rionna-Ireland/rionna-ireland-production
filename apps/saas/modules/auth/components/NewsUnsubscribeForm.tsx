"use client";

import { Alert, AlertTitle } from "@repo/ui/components/alert";
import { Button } from "@repo/ui/components/button";
import { AlertTriangleIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { unsubscribeNews } from "../actions/unsubscribe-news";

export function NewsUnsubscribeForm({ token }: { token?: string }) {
	const t = useTranslations("auth.unsubscribe");
	const [status, formAction, pending] = useActionState(unsubscribeNews, "idle");

	if (status === "done") {
		return (
			<div role="status">
				<h1 className="type-display-md">{t("doneTitle")}</h1>
				<p className="mt-1 text-muted-foreground">{t("doneMessage")}</p>
			</div>
		);
	}

	return (
		<>
			<h1 className="type-display-md">{t("title")}</h1>
			<p className="mt-1 mb-6 text-muted-foreground">
				{token ? t("message") : t("missingToken")}
			</p>
			{token && (
				<form action={formAction} className="gap-4 flex flex-col items-stretch">
					{status === "error" && (
						<Alert variant="error">
							<AlertTriangleIcon />
							<AlertTitle>{t("error")}</AlertTitle>
						</Alert>
					)}
					<input type="hidden" name="token" value={token} />
					<Button type="submit" loading={pending}>
						{t("confirm")}
					</Button>
				</form>
			)}
		</>
	);
}
