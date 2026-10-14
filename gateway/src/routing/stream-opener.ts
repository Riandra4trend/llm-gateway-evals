import { ATTEMPT_OUTCOME } from "@lge/contracts";
import { providerError } from "../providers/provider-error";
import type { TProviderAdapter, TProviderCall, TProviderEvent } from "../providers/provider-types";

export type TOpenedStream = {
	iterator: AsyncIterator<TProviderEvent>;
	first: TProviderEvent;
};

export const openStream = async (adapter: TProviderAdapter, call: TProviderCall): Promise<TOpenedStream> => {
	const iterator = adapter.stream(call)[Symbol.asyncIterator]();
	const first = await iterator.next();
	if (first.done === true) {
		throw providerError(ATTEMPT_OUTCOME.INVALID_RESPONSE);
	}
	return { iterator, first: first.value };
};
