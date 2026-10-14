import { match } from "ts-pattern";
import type { TResponder, TResponderInput } from "../sim-types";
import { briefingReply, taggingReply } from "./briefing";
import { generalReply } from "./general";
import { judgeReply } from "./judge";
import { kbAnswerReply } from "./kb-answer";
import { SIM_BRIEFING, SIM_STYLE_MARKER, SIM_TASK_MARKER } from "./phrases";
import { systemText } from "./text-tools";
import { ticketTriageReply } from "./ticket-triage";

export const defaultResponder: TResponder = (input: TResponderInput): string =>
	match(systemText(input.turns))
		.when(
			(system) => system.includes(SIM_TASK_MARKER.TICKET_TRIAGE),
			() => ticketTriageReply(input),
		)
		.when(
			(system) => system.includes(SIM_TASK_MARKER.KB_ANSWER),
			() => kbAnswerReply(input),
		)
		.when(
			(system) => system.includes(SIM_TASK_MARKER.JUDGE),
			() => judgeReply(input),
		)
		.when(
			(system) => system.toLowerCase().includes(SIM_STYLE_MARKER.TAGGING),
			() => taggingReply(input),
		)
		.when(
			(system) => system.toLowerCase().includes(SIM_STYLE_MARKER.LEGAL),
			() => briefingReply(input, SIM_BRIEFING.NOTE_LEGAL),
		)
		.when(
			(system) => system.toLowerCase().includes(SIM_STYLE_MARKER.RISK),
			() => briefingReply(input, SIM_BRIEFING.NOTE_RISK),
		)
		.when(
			(system) => system.toLowerCase().includes(SIM_STYLE_MARKER.CODE),
			() => briefingReply(input, SIM_BRIEFING.NOTE_CODE),
		)
		.otherwise(() => generalReply(input));

export { SIM_TASK_MARKER } from "./phrases";
export { TICKET_CATEGORY, TICKET_PRIORITY } from "./ticket-triage";
