import { describe, expect, it } from "vitest";
import { PREVIEW_LIMIT } from "../metering/request-record";
import { truncate } from "./meter-call";

describe("truncate", () => {
	it("keeps short previews unchanged", () => {
		expect(truncate("user: halo")).toBe("user: halo");
	});

	it("keeps the head and the tail of long previews so the latest user turn stays visible", () => {
		const text = `system: ${"kebijakan ".repeat(400)}\nuser: nomor saya [PHONE_1]`;
		const preview = truncate(text);
		expect(preview).toHaveLength(PREVIEW_LIMIT);
		expect(preview.startsWith("system: kebijakan")).toBe(true);
		expect(preview.endsWith("user: nomor saya [PHONE_1]")).toBe(true);
		expect(preview).toContain("\n...\n");
	});
});
