import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockUnsubscribe } = vi.hoisted(() => ({ mockUnsubscribe: vi.fn() }));

vi.mock("@repo/api/modules/mail/news-unsubscribe", () => ({
	unsubscribeFromNews: mockUnsubscribe,
}));
vi.mock("@repo/logs", () => ({ logger: { error: vi.fn() } }));

import { GET, POST } from "../route";

const URL_WITH_TOKEN = "https://app.test/api/email/unsubscribe?token=abc";

beforeEach(() => vi.clearAllMocks());

describe("/api/email/unsubscribe (S19-06)", () => {
	it("POST unsubscribes and returns 200", async () => {
		const response = await POST(new Request(URL_WITH_TOKEN, { method: "POST" }));

		expect(mockUnsubscribe).toHaveBeenCalledWith("abc");
		expect(response.status).toBe(200);
	});

	it("POST returns 500 when the database fails", async () => {
		mockUnsubscribe.mockRejectedValueOnce(new Error("db down"));

		const response = await POST(new Request(URL_WITH_TOKEN, { method: "POST" }));

		expect(response.status).toBe(500);
	});

	it("GET changes nothing and redirects to the confirm page", () => {
		const response = GET(new Request(URL_WITH_TOKEN));

		expect(mockUnsubscribe).not.toHaveBeenCalled();
		expect(response.status).toBe(303);
		expect(response.headers.get("location")).toBe("https://app.test/unsubscribe?token=abc");
	});
});
