import { hasPreviewAccess, parseCurrency, PREVIEW_COOKIE, PREVIEW_MAX_AGE } from "@repo/utils";
import { type NextRequest, NextResponse } from "next/server";

/**
 * Marketing's Join CTA sends preview visitors here with their preview token
 * (marketing and SaaS are separate origins, so the cookie can't be shared).
 * A valid token is copied into a SaaS cookie that unlocks signup + checkout.
 */
export async function GET(req: NextRequest) {
	const token = req.nextUrl.searchParams.get("token") ?? undefined;
	if (!(await hasPreviewAccess(token))) {
		return NextResponse.redirect(new URL("/login", req.url), 303);
	}

	// Keep the visitor's € / £ choice from the marketing site.
	const currency = parseCurrency(req.nextUrl.searchParams.get("currency"));
	const signup = new URL("/signup", req.url);
	if (currency) signup.searchParams.set("currency", currency);
	const res = NextResponse.redirect(signup, 303);
	res.cookies.set(PREVIEW_COOKIE, token as string, {
		httpOnly: true,
		secure: process.env.NODE_ENV === "production",
		sameSite: "lax",
		path: "/",
		maxAge: PREVIEW_MAX_AGE,
	});
	return res;
}
