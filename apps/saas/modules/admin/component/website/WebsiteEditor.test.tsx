import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@admin/hooks/use-admin-organization", () => ({
	useAdminOrganization: () => ({ organizationId: "org1" }),
}));
vi.mock("@config", () => ({ config: { marketingUrl: "https://rionna.test" } }));
vi.mock("@shared/lib/orpc-query-utils", () => {
	const path = (): unknown =>
		new Proxy(
			{},
			{
				get: (_, k: string) =>
					k === "queryOptions" || k === "mutationOptions" || k === "key"
						? () => ({ queryKey: ["x"] })
						: path(),
			},
		);
	return { orpc: path() };
});
vi.mock("@tanstack/react-query", () => ({
	useQuery: () => ({ data: undefined }),
	useMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
	useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("./website-blocks", () => ({
	useWebsiteBlocks: () => ({
		blocks: { hero: <p>HERO BLOCK</p>, horses: <p>HORSES BLOCK</p> },
		isDirty: false,
		changed: [],
		saving: false,
		save: vi.fn(),
		discard: vi.fn(),
	}),
}));

import { WebsiteEditor } from "./WebsiteEditor";

describe("WebsiteEditor", () => {
	const html = renderToStaticMarkup(<WebsiteEditor />);

	it("starts with the main heading open and the rest closed but still in the page", () => {
		expect(html).toContain("HERO BLOCK");
		expect(html).toContain("HORSES BLOCK");
		expect(html.match(/aria-expanded="true"/g)).toHaveLength(1);
		expect(html).toMatch(/id="section-home.horses"[^>]*hidden/);
	});

	it("labels fields in plain English", () => {
		expect(html).toContain("Closing sign-up banner");
		expect(html).toContain("Join button text");
	});
});
