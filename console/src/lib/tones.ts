import {
	BREAKER_STATE,
	GATE_VERDICT,
	REQUEST_STATUS,
	type TBreakerState,
	type TGateVerdict,
	type TRequestStatus,
} from "@lge/contracts";
import { match } from "ts-pattern";
import { TONE, type TTone } from "../components/ui/cn";

export const statusTone = (status: TRequestStatus): TTone =>
	match(status)
		.with(REQUEST_STATUS.OK, () => TONE.PASS)
		.with(REQUEST_STATUS.CACHED, () => TONE.INFO)
		.with(
			REQUEST_STATUS.BLOCKED,
			REQUEST_STATUS.RATE_LIMITED,
			REQUEST_STATUS.BUDGET_EXCEEDED,
			() => TONE.WARN,
		)
		.with(REQUEST_STATUS.FAILED, REQUEST_STATUS.STREAM_ERROR, () => TONE.FAIL)
		.with(REQUEST_STATUS.REJECTED, REQUEST_STATUS.CLIENT_CLOSED, () => TONE.NEUTRAL)
		.exhaustive();

export const breakerTone = (state: TBreakerState): TTone =>
	match(state)
		.with(BREAKER_STATE.CLOSED, () => TONE.PASS)
		.with(BREAKER_STATE.HALF_OPEN, () => TONE.WARN)
		.with(BREAKER_STATE.OPEN, () => TONE.FAIL)
		.exhaustive();

export const verdictTone = (verdict: TGateVerdict): TTone =>
	match(verdict)
		.with(GATE_VERDICT.PASS, () => TONE.PASS)
		.with(GATE_VERDICT.FAIL, () => TONE.FAIL)
		.exhaustive();
