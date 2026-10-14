import { CHAT_ROLE, PROMPT_LABEL, type TChatCompletionRequestInput } from "@lge/contracts";
import { match } from "ts-pattern";
import { pickFrom, type TRandom } from "./identities";
import { ALIAS, DEMO_KEY } from "./keys";
import {
	CODE_REVIEWS,
	CUSTOMER_MESSAGES,
	EMAIL_DRAFTS,
	FAQ_MESSAGES,
	GREETING_ASSISTANT,
	GREETING_USER,
	HR_QUESTIONS,
	LEGAL_TASKS,
	REVIEW_SNIPPETS,
	RISK_TASKS,
	SANDBOX_PROMPTS,
	STORE_CONTEXT,
	STORE_POLICY,
	type TTemplate,
} from "./templates";

const SYSTEM = {
	CUSTOMER: STORE_POLICY,
	RISK: "Anda analis risiko kredit internal. Jawab terstruktur dan ringkas.",
	LEGAL: "Anda asisten hukum korporat. Jawab dengan poin yang jelas.",
	HR: "Anda asisten HR internal. Jawab sesuai kebijakan perusahaan.",
	ENGINEERING: "Anda reviewer kode senior. Jawab teknis dan ringkas.",
	TAGGING: "Beri label sentimen dan topik untuk ulasan produk berikut.",
	SANDBOX: "Anda asisten serbaguna.",
} as const;

const REVIEW_PREFIX = "Ulasan: ";
const CONTEXT_HEADER = "\n\nArtikel bantuan yang relevan:\n";
const CS_REPLY = "cs-reply";
const PREMIUM_SHARE = 0.4;

type TBodyInput = {
	keyName: string;
	random: TRandom;
	cacheable: boolean;
	stream: boolean;
};

const chat = (
	model: string,
	system: string,
	user: string,
	extra: Partial<TChatCompletionRequestInput> = {},
): TChatCompletionRequestInput => ({
	model,
	messages: [
		{ role: CHAT_ROLE.SYSTEM, content: system },
		{ role: CHAT_ROLE.USER, content: user },
	],
	...extra,
});

const conversation = (
	model: string,
	user: string,
	extra: Partial<TChatCompletionRequestInput>,
): TChatCompletionRequestInput => ({
	model,
	messages: [
		{ role: CHAT_ROLE.SYSTEM, content: STORE_POLICY + CONTEXT_HEADER + STORE_CONTEXT },
		{ role: CHAT_ROLE.USER, content: GREETING_USER },
		{ role: CHAT_ROLE.ASSISTANT, content: GREETING_ASSISTANT },
		{ role: CHAT_ROLE.USER, content: user },
	],
	...extra,
});

const from = (templates: ReadonlyArray<TTemplate>, random: TRandom): string =>
	pickFrom(templates, random)(random);

export const buildBody = (input: TBodyInput): TChatCompletionRequestInput => {
	const { random, cacheable, stream } = input;
	const streaming = stream ? { stream: true, stream_options: { include_usage: true } } : {};
	return match(input.keyName)
		.with(DEMO_KEY.CS_CHAT, DEMO_KEY.OLD_APP, () =>
			cacheable
				? chat(ALIAS.DEFAULT, SYSTEM.CUSTOMER, pickFrom(FAQ_MESSAGES, random), {
						temperature: 0,
						...streaming,
					})
				: conversation(ALIAS.DEFAULT, from(CUSTOMER_MESSAGES, random), { temperature: 0.4, ...streaming }),
		)
		.with(DEMO_KEY.CS_EMAIL, () => ({
			model: ALIAS.DEFAULT,
			prompt: {
				name: CS_REPLY,
				label: PROMPT_LABEL.PRODUCTION,
				variables: { message: from(EMAIL_DRAFTS, random) },
			},
			temperature: 0.5,
		}))
		.with(DEMO_KEY.RISK, () => chat(ALIAS.LOCAL, SYSTEM.RISK, from(RISK_TASKS, random), { temperature: 0.2 }))
		.with(DEMO_KEY.LEGAL, () =>
			chat(ALIAS.PREMIUM, SYSTEM.LEGAL, from(LEGAL_TASKS, random), { max_tokens: 700, ...streaming }),
		)
		.with(DEMO_KEY.HR, () =>
			chat(ALIAS.DEFAULT, SYSTEM.HR, from(HR_QUESTIONS, random), {
				temperature: cacheable ? 0 : 0.3,
				...streaming,
			}),
		)
		.with(DEMO_KEY.ENGINEERING, () =>
			chat(
				random() < PREMIUM_SHARE ? ALIAS.PREMIUM : ALIAS.DEFAULT,
				SYSTEM.ENGINEERING,
				from(CODE_REVIEWS, random),
				{
					max_tokens: 600,
					...streaming,
				},
			),
		)
		.with(DEMO_KEY.DATA, () =>
			chat(ALIAS.ECONOMY, SYSTEM.TAGGING, REVIEW_PREFIX + pickFrom(REVIEW_SNIPPETS, random), {
				temperature: 0,
				max_tokens: 200,
			}),
		)
		.otherwise(() =>
			chat(ALIAS.PREMIUM, SYSTEM.SANDBOX, from(SANDBOX_PROMPTS, random), { max_tokens: 900, ...streaming }),
		);
};
