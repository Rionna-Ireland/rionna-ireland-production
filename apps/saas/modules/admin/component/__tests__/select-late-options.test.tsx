// @vitest-environment jsdom
import { Select, SelectContent, SelectItem, SelectTrigger } from "@repo/ui/components/select";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
vi.stubGlobal(
	"ResizeObserver",
	class {
		observe() {}
		unobserve() {}
		disconnect() {}
	},
);

function mount() {
	const container = document.body.appendChild(document.createElement("div"));
	const root = createRoot(container);
	return { container, render: (ui: React.ReactNode) => act(async () => root.render(ui)) };
}

it("keeps a saved Select value whose option has not loaded yet", async () => {
	const onValueChange = vi.fn();
	const { render } = mount();
	const form = (value: string) => (
		<form>
			<Select value={value} onValueChange={onValueChange}>
				<SelectTrigger />
				<SelectContent>
					<SelectItem value="other">Other</SelectItem>
				</SelectContent>
			</Select>
		</form>
	);
	await render(form(""));
	await render(form("h1"));
	expect(onValueChange).not.toHaveBeenCalled();
});
