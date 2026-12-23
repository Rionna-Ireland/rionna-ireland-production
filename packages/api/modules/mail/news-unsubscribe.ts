/**
 * One-click unsubscribe for news emails (S19-06). The token is the user id plus
 * an HMAC keyed with BETTER_AUTH_SECRET, so no DB column is needed. It never
 * expires and can only turn off news emails.
 */

import { createHmac, timingSafeEqual } from "node:crypto";

import { db } from "@repo/database";

function sign(userId: string): Buffer {
	const secret = process.env.BETTER_AUTH_SECRET;
	if (!secret) throw new Error("BETTER_AUTH_SECRET is not set");
	return createHmac("sha256", secret).update(`news-email:${userId}`).digest();
}

export function signNewsUnsubscribeToken(userId: string): string {
	return `${userId}.${sign(userId).toString("base64url")}`;
}

function verify(token: unknown): string | null {
	if (typeof token !== "string") return null;
	const [userId, sig, extra] = token.split(".");
	if (!userId || !sig || extra !== undefined) return null;
	const given = Buffer.from(sig, "base64url");
	const want = sign(userId);
	return given.length === want.length && timingSafeEqual(given, want) ? userId : null;
}

/** A bad token or unknown user is a quiet no-op. Throws only on a database error. */
export async function unsubscribeFromNews(token: unknown): Promise<void> {
	const userId = verify(token);
	if (!userId) return;

	const user = await db.user.findUnique({
		where: { id: userId },
		select: { emailPreferences: true },
	});
	if (!user) return;

	await db.user.update({
		where: { id: userId },
		data: {
			emailPreferences: {
				...((user.emailPreferences as Record<string, boolean>) ?? {}),
				newsPost: false,
			},
		},
	});
}
