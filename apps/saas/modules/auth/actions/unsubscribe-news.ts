"use server";

import { unsubscribeFromNews } from "@repo/api/modules/mail/news-unsubscribe";
import { logger } from "@repo/logs";

export type UnsubscribeNewsStatus = "idle" | "done" | "error";

/** Every token ends in "done", so the page reveals nothing about who is a member. */
export async function unsubscribeNews(
	_previous: UnsubscribeNewsStatus,
	formData: FormData,
): Promise<UnsubscribeNewsStatus> {
	try {
		await unsubscribeFromNews(formData.get("token"));
		return "done";
	} catch (error) {
		logger.error(error, { ctx: "unsubscribeNews" });
		return "error";
	}
}
