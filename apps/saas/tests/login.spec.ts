import { expect, test } from "@playwright/test";

test.describe("login page", () => {
	test("should load and show all relevant login form components", async ({ page }) => {
		await page.goto("/login");

		// Main heading and subtitle
		await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
		await expect(page.getByText("Please enter your credentials to sign in.")).toBeVisible();

		// Email field
		await expect(page.getByRole("textbox", { name: /email/i })).toBeVisible();

		// Password field and forgot password link
		const passwordInput = page.locator('input[autocomplete="current-password"]');
		await expect(passwordInput).toBeVisible();
		await expect(page.getByRole("link", { name: "Forgot password?" })).toBeVisible();

		// Submit button (password mode)
		await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();

		// Sign up link
		await expect(page.getByRole("link", { name: /Create an account/ })).toBeVisible();
		await expect(page.getByText("Don't have an account yet?")).toBeVisible();
	});
});
