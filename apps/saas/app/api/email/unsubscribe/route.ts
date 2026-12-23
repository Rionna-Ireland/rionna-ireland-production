import { unsubscribeFromNews } from "@repo/api/modules/mail/news-unsubscribe";
import { logger } from "@repo/logs";

/**
 * S19-06 one-click unsubscribe (RFC 8058): mail apps POST here from the
 * `List-Unsubscribe` header. Every token gets 200, so it reveals nothing. Only a
 * database failure returns 500, so the mail app can retry.
 */
export async function POST(request: Request): Promise<Response> {
	try {
		await unsubscribeFromNews(new URL(request.url).searchParams.get("token"));
	} catch (error) {
		logger.error(error, { ctx: "newsOneClickUnsubscribe" });
		return new Response(null, { status: 500 });
	}
	return new Response(null, { status: 200 });
}

/** Link scanners open links, so a GET never unsubscribes. It goes to the confirm page. */
export function GET(request: Request): Response {
	const url = new URL(request.url);
	return Response.redirect(new URL(`/unsubscribe${url.search}`, url.origin), 303);
}
