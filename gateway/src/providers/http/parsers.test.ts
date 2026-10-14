import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { parseNdjson } from "./ndjson";
import { parseSse, type TSseEvent } from "./sse";

const streamOf = (chunks: ReadonlyArray<string>): ReadableStream<Uint8Array> => {
	const encoder = new TextEncoder();
	return new ReadableStream<Uint8Array>({
		start: (controller): void => {
			A.forEach(chunks, (chunk) => controller.enqueue(encoder.encode(chunk)));
			controller.close();
		},
	});
};

const collect = async <T>(source: AsyncIterable<T>): Promise<ReadonlyArray<T>> => {
	const items: Array<T> = [];
	for await (const item of source) {
		items.push(item);
	}
	return items;
};

describe("parseSse", () => {
	it("joins multi-line data, keeps event names and skips comments", async () => {
		const events = await collect(
			parseSse(streamOf([": keep-alive\n", "event: delta\ndata: a\ndata: b\n\n", "data: c\n\n"])),
		);
		expect(events).toEqual<ReadonlyArray<TSseEvent>>([
			{ event: "delta", data: "a\nb" },
			{ event: null, data: "c" },
		]);
	});

	it("handles CRLF split across chunks and a final event without a blank line", async () => {
		const events = await collect(parseSse(streamOf(['data: {"x":1}\r', "\n\r\n", 'data: {"x"', ":2}"])));
		expect(A.map(events, (event) => event.data)).toEqual(['{"x":1}', '{"x":2}']);
	});
});

describe("parseNdjson", () => {
	it("parses one JSON value per line across chunk boundaries", async () => {
		const schema = z.object({ n: z.number() });
		const values = await collect(parseNdjson(streamOf(['{"n":1}\n{"n"', ":2}\n\n", '{"n":3}']), schema));
		expect(values).toEqual([{ n: 1 }, { n: 2 }, { n: 3 }]);
	});
});
