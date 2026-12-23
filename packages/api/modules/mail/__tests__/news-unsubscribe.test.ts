import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockFindUnique, mockUpdate } = vi.hoisted(() => ({
	mockFindUnique: vi.fn(),
	mockUpdate: vi.fn(),
}));

vi.mock("@repo/database", () => ({
	db: { user: { findUnique: mockFindUnique, update: mockUpdate } },
}));

import { signNewsUnsubscribeToken, unsubscribeFromNews } from "../news-unsubscribe";

beforeEach(() => {
	vi.clearAllMocks();
	process.env.BETTER_AUTH_SECRET = "test-secret";
	mockFindUnique.mockResolvedValue({ emailPreferences: { other: true, newsPost: true } });
});

describe("unsubscribeFromNews (S19-06)", () => {
	it("turns off news only and keeps other preferences", async () => {
		await unsubscribeFromNews(signNewsUnsubscribeToken("u1"));

		expect(mockUpdate).toHaveBeenCalledWith({
			where: { id: "u1" },
			data: { emailPreferences: { other: true, newsPost: false } },
		});
	});

	it("does nothing for a changed, malformed or missing token", async () => {
		const signature = signNewsUnsubscribeToken("u1").split(".")[1];
		for (const token of [`u2.${signature}`, "u1.abc", "u1", "", null, `u1.${signature}.x`]) {
			await unsubscribeFromNews(token);
		}

		expect(mockFindUnique).not.toHaveBeenCalled();
		expect(mockUpdate).not.toHaveBeenCalled();
	});

	it("does nothing when the user no longer exists", async () => {
		mockFindUnique.mockResolvedValue(null);

		await unsubscribeFromNews(signNewsUnsubscribeToken("gone"));

		expect(mockUpdate).not.toHaveBeenCalled();
	});
});
