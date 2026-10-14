import { ERROR_CODE, type TPromptMessage } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { gatewayError } from "../platform/errors";

const VARIABLE = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g;

export const variablesOf = (messages: ReadonlyArray<TPromptMessage>): ReadonlyArray<string> =>
	A.uniq(
		A.flat(
			A.map(messages, (message) => A.map([...message.content.matchAll(VARIABLE)], (found) => found[1] ?? "")),
		),
	);

export const renderMessages = (
	messages: ReadonlyArray<TPromptMessage>,
	variables: Readonly<Record<string, string>>,
): ReadonlyArray<TPromptMessage> => {
	const missing = A.filter(variablesOf(messages), (name) => variables[name] === undefined);
	if (A.isNotEmpty(missing)) {
		throw gatewayError(ERROR_CODE.PROMPT_VARIABLE_MISSING, { missing });
	}
	return A.map(messages, (message) => ({
		...message,
		content: message.content.replace(
			VARIABLE,
			(_whole: string, name: string): string => variables[name] ?? "",
		),
	}));
};
