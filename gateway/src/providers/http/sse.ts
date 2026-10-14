import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { readLines } from "./line-reader";

export type TSseEvent = {
	event: string | null;
	data: string;
};

type TSseState = {
	event: string | null;
	data: ReadonlyArray<string>;
};

type TSseStep = {
	state: TSseState;
	emitted: TSseEvent | null;
};

const EMPTY_STATE: TSseState = { event: null, data: [] };
const COMMENT_PREFIX = ":";
const FIELD_SEPARATOR = ":";
const SSE_FIELD = { DATA: "data", EVENT: "event" } as const;

const splitField = (line: string): readonly [string, string] => {
	const separator = line.indexOf(FIELD_SEPARATOR);
	if (separator === -1) {
		return [line, ""];
	}
	const value = line.slice(separator + 1);
	return [line.slice(0, separator), value.startsWith(" ") ? value.slice(1) : value];
};

const dispatch = (state: TSseState): TSseStep => ({
	state: EMPTY_STATE,
	emitted: A.isEmpty(state.data) ? null : { event: state.event, data: A.join(state.data, "\n") },
});

export const consumeSseLine = (state: TSseState, line: string): TSseStep =>
	match(line)
		.when(
			(value) => value === "",
			() => dispatch(state),
		)
		.when(
			(value) => value.startsWith(COMMENT_PREFIX),
			() => ({ state, emitted: null }),
		)
		.otherwise((value) => {
			const [field, fieldValue] = splitField(value);
			return match(field)
				.with(SSE_FIELD.DATA, () => ({
					state: { ...state, data: A.append(state.data, fieldValue) },
					emitted: null,
				}))
				.with(SSE_FIELD.EVENT, () => ({ state: { ...state, event: fieldValue }, emitted: null }))
				.otherwise(() => ({ state, emitted: null }));
		});

export const parseSse = async function* (body: ReadableStream<Uint8Array>): AsyncGenerator<TSseEvent> {
	let state = EMPTY_STATE;
	for await (const line of readLines(body)) {
		const step = consumeSseLine(state, line);
		state = step.state;
		if (step.emitted !== null) {
			yield step.emitted;
		}
	}
	const last = dispatch(state).emitted;
	if (last !== null) {
		yield last;
	}
};
