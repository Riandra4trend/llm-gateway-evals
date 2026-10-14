import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { LOG_EVENT } from "./log-events";
import { createLogger, LOG_LEVEL, type TLogger, type TLogLevel } from "./logger";
import { MEMORY_DATABASE, migrate, openDatabase } from "./sqlite";
import { createVirtualClock } from "./virtual-clock";

describe("virtual clock", () => {
	it("fires sleeps in virtual time order without real waiting", async () => {
		const clock = createVirtualClock(1_000);
		const order: Array<number> = [];
		await Promise.all([
			clock.sleep(300).then(() => order.push(clock.now())),
			clock.sleep(100).then(() => order.push(clock.now())),
		]);
		expect(order).toEqual([1_100, 1_300]);
	});

	it("lets a shorter timer win a race and keeps cancelled timers from firing", async () => {
		const clock = createVirtualClock(0);
		const controller = new AbortController();
		const slow = clock.sleep(8_000, controller.signal).then(
			() => "provider",
			() => "aborted",
		);
		const winner = await Promise.race([slow, clock.sleep(2_000).then(() => "timeout")]);
		controller.abort();
		expect(winner).toBe("timeout");
		expect(await slow).toBe("aborted");
		expect(clock.now()).toBe(2_000);
		expect(clock.pendingTimers()).toBe(0);
	});

	it("advances manually when auto advance is off", async () => {
		const clock = createVirtualClock(0, { autoAdvance: false });
		let fired = false;
		clock.setTimer(500, () => {
			fired = true;
		});
		await clock.advanceBy(499);
		expect(fired).toBe(false);
		await clock.advanceBy(1);
		expect(fired).toBe(true);
	});
});

describe("logger", () => {
	const capture = (level: TLogLevel): { lines: Array<string>; logger: TLogger } => {
		const lines: Array<string> = [];
		const logger = createLogger({
			service: "test",
			version: "9.9.9",
			env: "test",
			level,
			sink: (line) => lines.push(line),
			now: () => 0,
		});
		return { lines, logger };
	};

	it("writes one JSON object per line with the shared fields", () => {
		const { lines, logger } = capture(LOG_LEVEL.INFO);
		logger.child({ request_id: "req_1" }).info(LOG_EVENT.CHAT_COMPLETED, { latency_ms: 12 });
		expect(A.length(lines)).toBe(1);
		expect(JSON.parse(lines[0] ?? "")).toEqual({
			ts: "1970-01-01T00:00:00.000Z",
			level: "info",
			service: "test",
			version: "9.9.9",
			env: "test",
			msg: LOG_EVENT.CHAT_COMPLETED,
			request_id: "req_1",
			latency_ms: 12,
		});
	});

	it("redacts sensitive keys, secrets and personal data in values", () => {
		const { lines, logger } = capture(LOG_LEVEL.DEBUG);
		logger.warn(LOG_EVENT.CHAT_FAILED, {
			authorization: "Bearer lge_abcdefghijklmnop",
			messages: [{ content: "NIK 3171014501900007" }],
			note: "pelanggan NIK 3171014501900007 telp 0812-0000-1234 token Bearer abc.def",
			input_tokens: 42,
		});
		const record = JSON.parse(lines[0] ?? "");
		expect(record.authorization).toBe("[REDACTED]");
		expect(record.messages).toBe("[REDACTED]");
		expect(record.note).toBe("pelanggan NIK [NIK] telp [PHONE] token [REDACTED]");
		expect(record.input_tokens).toBe(42);
	});

	it("drops lines below the configured level", () => {
		const { lines, logger } = capture(LOG_LEVEL.WARN);
		logger.info(LOG_EVENT.CHAT_COMPLETED);
		logger.error(LOG_EVENT.CHAT_FAILED);
		expect(A.length(lines)).toBe(1);
	});
});

describe("sqlite migrations", () => {
	it("applies every migration once", () => {
		const db = openDatabase(MEMORY_DATABASE, 0);
		expect(A.length(migrate(db, 1))).toBe(0);
		const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all();
		expect(A.map(tables, (row) => row.name)).toEqual(
			expect.arrayContaining(["api_keys", "requests", "spans", "prompt_versions", "eval_runs"]),
		);
		db.close();
	});
});
