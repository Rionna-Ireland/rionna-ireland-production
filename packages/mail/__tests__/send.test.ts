import { beforeEach, expect, it, vi } from "vitest";

const { mockSend, mockError } = vi.hoisted(() => ({ mockSend: vi.fn(), mockError: vi.fn() }));

vi.mock("resend", () => ({
	Resend: class {
		emails = { send: mockSend };
	},
}));
vi.mock("@repo/logs", () => ({ logger: { error: mockError } }));

import { sendEmail } from "../lib/send";

const EMAIL = { to: "member@example.com", subject: "Hi", text: "Hi" };

beforeEach(() => vi.clearAllMocks());

it("reports and logs a send that Resend rejects", async () => {
	mockSend.mockResolvedValue({ data: null, error: { message: "domain not verified" } });

	expect(await sendEmail(EMAIL)).toBe(false);
	expect(mockError).toHaveBeenCalledTimes(1);
});

it("returns true when Resend accepts the email", async () => {
	mockSend.mockResolvedValue({ data: { id: "1" }, error: null });

	expect(await sendEmail(EMAIL)).toBe(true);
	expect(mockError).not.toHaveBeenCalled();
});
