import { afterEach, describe, expect, it, vi } from "vitest";

import { hasPreviewAccess, hasPreviewAccessFromHeaders, previewToken } from "../preview-access";

describe("hasPreviewAccess", () => {
	it("accepts the token for the current password only", async () => {
		const token = await previewToken("hunter2");
		expect(await hasPreviewAccess(token, "hunter2")).toBe(true);
		expect(await hasPreviewAccess(token, "rotated")).toBe(false);
		expect(await hasPreviewAccess("hunter2", "hunter2")).toBe(false);
	});

	it("is off without a password or cookie", async () => {
		expect(await hasPreviewAccess(await previewToken(""), undefined)).toBe(false);
		expect(await hasPreviewAccess(undefined, "hunter2")).toBe(false);
	});
});

describe("hasPreviewAccessFromHeaders", () => {
	afterEach(() => vi.unstubAllEnvs());

	it("reads the preview cookie out of the cookie header", async () => {
		vi.stubEnv("MARKETING_PREVIEW_PASSWORD", "hunter2");
		const token = await previewToken("hunter2");
		const h = (cookie: string) => new Headers({ cookie });
		expect(await hasPreviewAccessFromHeaders(h(`a=1; rionna-preview=${token}; b=2`))).toBe(
			true,
		);
		expect(await hasPreviewAccessFromHeaders(h("rionna-preview=nope"))).toBe(false);
		expect(await hasPreviewAccessFromHeaders(new Headers())).toBe(false);
		expect(await hasPreviewAccessFromHeaders(undefined)).toBe(false);
	});
});
