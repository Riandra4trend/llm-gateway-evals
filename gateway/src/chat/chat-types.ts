import type { TChatCompletionRequest, TFinishReason, TRequestStatus } from "@lge/contracts";
import type { TAliasConfig } from "../bootstrap/gateway-config";
import type { TCachedCompletion } from "../cache/response-cache";
import type { TKeyRecord } from "../metering/key-repo";
import type { TTrace } from "../observability/tracer";
import type { TGuardOutcome } from "../pii/guard";
import type { EGatewayError } from "../platform/errors";
import type { TLogger } from "../platform/logger";
import type { TReservation } from "../policy/budget-ledger";
import type { TTokenUsage } from "../policy/pricing";
import type { TProviderMessage } from "../providers/provider-types";
import type { TAttemptRecord, TRouteTarget } from "../routing/router";

export type TChatContext = {
	requestId: string;
	startedAt: number;
	key: TKeyRecord;
	trace: TTrace;
	logger: TLogger;
	clientSignal: AbortSignal;
	cacheControl: string | undefined;
	fallbackControl: string | undefined;
	timeoutHeader: string | undefined;
};

export type TCallParams = {
	maxTokens: number;
	temperature: number | null;
	topP: number | null;
	stop: ReadonlyArray<string>;
	seed: number | null;
	jsonMode: boolean;
};

export type TPartial = {
	aliasName: string;
	stream: boolean;
	guard: TGuardOutcome<TProviderMessage> | null;
	reservedTokens: number;
};

export type TPrepared = TPartial & {
	request: TChatCompletionRequest;
	alias: TAliasConfig;
	chain: ReadonlyArray<TRouteTarget>;
	guard: TGuardOutcome<TProviderMessage>;
	messages: ReadonlyArray<TProviderMessage>;
	params: TCallParams;
	inputEstimate: number;
	reservation: TReservation | null;
	cacheKey: string | null;
	cached: TCachedCompletion | null;
	remainingRequests: number;
	remainingTokens: number;
	budgetRemainingMicro: number | null;
	fallback: boolean;
	deadlineMs: number;
};

export type TPrepareResult =
	| { ok: true; prepared: TPrepared }
	| { ok: false; error: EGatewayError; partial: TPartial };

export type TCallResult = {
	status: TRequestStatus;
	httpStatus: number;
	errorCode: string | null;
	error: EGatewayError | null;
	target: TRouteTarget | null;
	usage: TTokenUsage | null;
	usageEstimated: boolean;
	attempts: ReadonlyArray<TAttemptRecord>;
	guardedResponse: string;
	finishReason: TFinishReason | null;
	ttftMs: number | null;
	cacheHit: boolean;
};
