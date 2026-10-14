import { CHAT_ROLE, ERROR_CODE, PROMPT_LABEL, type TPromptMessage } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { MEMORY_DATABASE, openDatabase } from "../platform/sqlite";
import { createVirtualClock } from "../platform/virtual-clock";
import { createPromptRegistry, type TPromptRegistry } from "./prompt-registry";
import { renderMessages } from "./prompt-render";

const registry = (): TPromptRegistry =>
	createPromptRegistry(openDatabase(MEMORY_DATABASE, 0), createVirtualClock(0));

const triage = (instruction: string): { messages: ReadonlyArray<TPromptMessage>; note: string } => ({
	messages: [
		{ role: CHAT_ROLE.SYSTEM, content: `[task:ticket-triage] ${instruction}` },
		{ role: CHAT_ROLE.USER, content: "Tiket: {{ ticket }}" },
	],
	note: instruction,
});

describe("prompt registry", () => {
	it("numbers versions and extracts their variables", () => {
		const prompts = registry();
		expect(prompts.createVersion("ticket-triage", triage("Klasifikasikan tiket.")).version).toBe(1);
		const second = prompts.createVersion("ticket-triage", triage("Balas hanya dengan JSON."));
		expect(second.version).toBe(2);
		expect(second.variables).toEqual(["ticket"]);
		expect(A.map(prompts.list()[0]?.versions ?? [], (version) => version.version)).toEqual([2, 1]);
	});

	it("resolves by label, by version and falls back to production, then latest", () => {
		const prompts = registry();
		prompts.createVersion("ticket-triage", triage("v1"));
		prompts.createVersion("ticket-triage", triage("v2"));
		expect(prompts.resolve({ name: "ticket-triage" }).version).toBe(2);
		prompts.setLabel("ticket-triage", PROMPT_LABEL.PRODUCTION, 1);
		prompts.setLabel("ticket-triage", PROMPT_LABEL.STAGING, 2);
		expect(prompts.resolve({ name: "ticket-triage" }).version).toBe(1);
		expect(prompts.resolve({ name: "ticket-triage", label: PROMPT_LABEL.STAGING }).version).toBe(2);
		expect(prompts.resolve({ name: "ticket-triage", version: 1 }).note).toBe("v1");
		prompts.setLabel("ticket-triage", PROMPT_LABEL.PRODUCTION, 2);
		expect(prompts.get("ticket-triage")?.labels).toEqual({ production: 2, staging: 2 });
	});

	it("refuses unknown prompts, labels and versions", () => {
		const prompts = registry();
		prompts.createVersion("ticket-triage", triage("v1"));
		expect(() => prompts.resolve({ name: "missing" })).toThrowError(
			expect.objectContaining({ code: ERROR_CODE.PROMPT_NOT_FOUND }),
		);
		expect(() => prompts.resolve({ name: "ticket-triage", label: "canary" })).toThrowError(
			expect.objectContaining({ code: ERROR_CODE.PROMPT_NOT_FOUND }),
		);
		expect(() => prompts.setLabel("ticket-triage", PROMPT_LABEL.PRODUCTION, 9)).toThrowError(
			expect.objectContaining({ code: ERROR_CODE.PROMPT_NOT_FOUND }),
		);
	});
});

describe("renderMessages", () => {
	it("fills variables and names the missing ones", () => {
		const messages = triage("x").messages;
		expect(renderMessages(messages, { ticket: "Paket belum sampai" })[1]?.content).toBe(
			"Tiket: Paket belum sampai",
		);
		expect(() => renderMessages(messages, {})).toThrowError(
			expect.objectContaining({ code: ERROR_CODE.PROMPT_VARIABLE_MISSING, details: { missing: ["ticket"] } }),
		);
	});
});
