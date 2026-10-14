import type { z } from "zod";
import { readLines } from "./line-reader";
import { parseJsonText } from "./post";

export const parseNdjson = async function* <T>(
	body: ReadableStream<Uint8Array>,
	schema: z.ZodType<T>,
): AsyncGenerator<T> {
	for await (const line of readLines(body)) {
		if (line.trim() !== "") {
			yield parseJsonText(line, schema);
		}
	}
};
