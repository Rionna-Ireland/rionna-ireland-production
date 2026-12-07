import { hasPreviewAccess, PREVIEW_COOKIE, PREVIEW_MAX_AGE } from "@repo/utils";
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

	const res = NextResponse.redirect(new URL("/signup", req.url), 303);
	res.cookies.set(PREVIEW_COOKIE, token as string, {
		httpOnly: true,
		secure: process.env.NODE_ENV === "production",
		sameSite: "lax",
		path: "/",
		maxAge: PREVIEW_MAX_AGE,
	});
	return res;
}
