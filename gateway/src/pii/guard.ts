import { PII_KIND, PII_MODE, type TChatRole, type TPiiKind, type TPiiMode } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { canonicalPhone } from "./contact";
import { detectPii } from "./detect";
import { digitsOnly, type TPiiMatch } from "./pii-types";
import { highestPlaceholderIndex, placeholderFor, redactionFor } from "./placeholder";

export type TGuardMessage = {
	role: TChatRole;
	content: string;
};

export type TPiiCounts = Partial<Record<TPiiKind, number>>;

export type TGuardFinding = TPiiMatch & {
	replacement: string;
	messageIndex: number;
};

export type TGuardOutcome<T extends TGuardMessage = TGuardMessage> = {
	mode: TPiiMode;
	blocked: boolean;
	messages: ReadonlyArray<T>;
	vault: ReadonlyMap<string, string>;
	counts: TPiiCounts;
	findings: ReadonlyArray<TGuardFinding>;
};

type TReplacer = (found: TPiiMatch) => string;

type TRewrite = {
	cursor: number;
	parts: ReadonlyArray<string>;
	applied: ReadonlyArray<TPiiMatch & { replacement: string }>;
};

const valueKey = (found: TPiiMatch): string =>
	match(found.kind)
		.with(PII_KIND.EMAIL, () => found.value.toLowerCase())
		.with(PII_KIND.PHONE, () => canonicalPhone(found.value))
		.otherwise(() => digitsOnly(found.value));

const createTokeniser = (
	highest: Partial<Record<TPiiKind, number>>,
): { replacer: TReplacer; vault: Map<string, string> } => {
	const assigned = new Map<string, string>();
	const counters = new Map<TPiiKind, number>();
	const vault = new Map<string, string>();
	const replacer: TReplacer = (found: TPiiMatch): string => {
		const key = `${found.kind}:${valueKey(found)}`;
		const existing = assigned.get(key);
		if (existing !== undefined) {
			return existing;
		}
		const index = (counters.get(found.kind) ?? highest[found.kind] ?? 0) + 1;
		const placeholder = placeholderFor(found.kind, index);
		counters.set(found.kind, index);
		assigned.set(key, placeholder);
		vault.set(placeholder, found.value);
		return placeholder;
	};
	return { replacer, vault };
};

const rewrite = (text: string, findings: ReadonlyArray<TPiiMatch>, replacer: TReplacer): TRewrite => {
	const rewritten = A.reduce(findings, { cursor: 0, parts: [], applied: [] } as TRewrite, (state, found) => {
		const replacement = replacer(found);
		return {
			cursor: found.end,
			parts: A.concat(state.parts, [text.slice(state.cursor, found.start), replacement]),
			applied: A.append(state.applied, { ...found, replacement }),
		};
	});
	return { ...rewritten, parts: A.append(rewritten.parts, text.slice(rewritten.cursor)) };
};

export const countByKind = (findings: ReadonlyArray<TPiiMatch>): TPiiCounts =>
	A.reduce(findings, {} as TPiiCounts, (counts, found) => ({
		...counts,
		[found.kind]: (counts[found.kind] ?? 0) + 1,
	}));

export const guardMessages = <T extends TGuardMessage>(
	messages: ReadonlyArray<T>,
	mode: TPiiMode,
): TGuardOutcome<T> => {
	const tokeniser = createTokeniser(highestPlaceholderIndex(A.map(messages, (message) => message.content)));
	const replacer: TReplacer = (found: TPiiMatch): string =>
		mode === PII_MODE.TOKENISE ? tokeniser.replacer(found) : redactionFor(found.kind);
	const rewritten = A.mapWithIndex(messages, (index, message) => {
		const result = rewrite(message.content, detectPii(message.content), replacer);
		return {
			message: { ...message, content: A.join(result.parts, "") } as T,
			findings: A.map(result.applied, (found): TGuardFinding => ({ ...found, messageIndex: index })),
		};
	});
	const findings = A.flat(A.map(rewritten, (entry) => entry.findings));
	return {
		mode,
		blocked: mode === PII_MODE.BLOCK && A.isNotEmpty(findings),
		messages: A.map(rewritten, (entry) => entry.message),
		vault: mode === PII_MODE.TOKENISE ? tokeniser.vault : new Map<string, string>(),
		counts: countByKind(findings),
		findings,
	};
};
