import {
	CHAT_ROLE,
	chatCompletionRequestSchema,
	ERROR_CODE,
	type TChatCompletionRequest,
	type TChatMessageInput,
	type TChatRole,
	UNSUPPORTED_CHAT_FIELDS,
} from "@lge/contracts";
import { A, G } from "@mobily/ts-belt";
import type { z } from "zod";
import { gatewayError, type TFieldIssue } from "../platform/errors";
import type { TProviderMessage, TProviderRole } from "../providers/provider-types";

export const INPUT_ISSUE = {
	UNSUPPORTED: "not_supported_by_this_gateway",
	INVALID_JSON: "body_is_not_valid_json",
} as const;

export const issuesOf = (error: z.ZodError): ReadonlyArray<TFieldIssue> =>
	A.map(error.issues, (issue) => ({
		loc: A.map(issue.path, (segment) => (typeof segment === "number" ? segment : String(segment))),
		msg: issue.message,
	}));

export const parseChatRequest = (body: unknown): TChatCompletionRequest => {
	if (G.isObject(body)) {
		const record = body as Record<string, unknown>;
		const unsupported = A.filter(
			UNSUPPORTED_CHAT_FIELDS,
			(field) => record[field] !== undefined && record[field] !== null,
		);
		if (A.isNotEmpty(unsupported)) {
			throw gatewayError(
				ERROR_CODE.UNSUPPORTED_PARAMETER,
				A.map(unsupported, (field) => ({ loc: [field], msg: INPUT_ISSUE.UNSUPPORTED })),
			);
		}
	}
	const parsed = chatCompletionRequestSchema.safeParse(body);
	if (!parsed.success) {
		throw gatewayError(ERROR_CODE.VALIDATION, issuesOf(parsed.error));
	}
	return parsed.data;
};

export const contentText = (content: TChatMessageInput["content"]): string =>
	G.isString(content)
		? content
		: A.join(
				A.map(content, (part) => part.text),
				"",
			);

export const providerRole = (role: TChatRole): TProviderRole =>
	role === CHAT_ROLE.DEVELOPER ? CHAT_ROLE.SYSTEM : role;

export const toProviderMessages = (
	messages: ReadonlyArray<TChatMessageInput>,
): ReadonlyArray<TProviderMessage> =>
	A.map(messages, (message) => ({ role: providerRole(message.role), content: contentText(message.content) }));
