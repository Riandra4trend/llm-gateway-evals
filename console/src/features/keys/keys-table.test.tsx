import { KEY_STATUS, PII_MODE, type TApiKey } from "@lge/contracts";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MaskedText } from "../../components/ui/masked-text";
import { KEYS_MESSAGE } from "../../messages/keys/message";
import { keysTotals } from "./keys-summary";
import { KeysTable } from "./keys-table";

const apiKey = (overrides: Partial<TApiKey>): TApiKey => ({
	id: "key_000000000001",
	name: "cs-chat-assistant",
	team: "Customer Care",
	prefix: "lge_abcdefgh",
	status: KEY_STATUS.ACTIVE,
	piiMode: PII_MODE.TOKENISE,
	cacheEnabled: true,
	allowedModels: ["chat-default", "chat-economy", "local-private"],
	rpmLimit: 300,
	tpmLimit: 200_000,
	monthlyBudgetIdr: 20_000,
	monthSpendMicroIdr: 17_000_000_000,
	reservedMicroIdr: 0,
	requests24h: 250,
	lastUsedAt: null,
	createdAt: 0,
	...overrides,
});

afterEach(() => cleanup());

describe("KeysTable", () => {
	it("shows the budget meter and disables actions on revoked keys", () => {
		const onRevoke = vi.fn();
		const active = apiKey({});
		const revoked = apiKey({ id: "key_000000000002", name: "old-mobile-app", status: KEY_STATUS.REVOKED });
		render(<KeysTable keys={[active, revoked]} onEdit={vi.fn()} onRevoke={onRevoke} />);

		const meters = screen.getAllByRole("meter");
		expect(meters[0]?.getAttribute("aria-valuenow")).toBe("85");

		const rows = screen.getAllByRole("row");
		const revokedRow = rows[2] as HTMLElement;
		expect(within(revokedRow).getByRole("button", { name: KEYS_MESSAGE.REVOKE })).toHaveProperty(
			"disabled",
			true,
		);

		fireEvent.click(within(rows[1] as HTMLElement).getByRole("button", { name: KEYS_MESSAGE.REVOKE }));
		expect(onRevoke).toHaveBeenCalledWith(active);
		expect(within(rows[1] as HTMLElement).getByText("+1")).toBeTruthy();
	});

	it("totals spend over all keys but budgets over active keys only", () => {
		const totals = keysTotals([
			apiKey({}),
			apiKey({
				id: "key_2",
				status: KEY_STATUS.REVOKED,
				monthlyBudgetIdr: 3_000,
				monthSpendMicroIdr: 1_000_000,
			}),
		]);
		expect(totals).toMatchObject({ active: 1, revoked: 1, budgetIdr: 20_000, nearBudget: 1 });
		expect(totals.spentMicro).toBe(17_001_000_000);
	});
});

describe("MaskedText", () => {
	it("marks placeholders so redacted values stand out", () => {
		const { container } = render(<MaskedText text="Nomor saya [PHONE_1], NIK [NIK_1]" />);
		const marks = container.querySelectorAll("mark");
		expect(Array.from(marks, (mark) => mark.textContent)).toEqual(["[PHONE_1]", "[NIK_1]"]);
	});
});
