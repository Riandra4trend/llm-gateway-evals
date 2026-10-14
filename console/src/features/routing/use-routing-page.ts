import type { TPlaygroundInput, TRouting } from "@lge/contracts";
import { A } from "@mobily/ts-belt";
import type { UseMutationResult, UseQueryResult } from "@tanstack/react-query";
import { useState } from "react";
import { useRouting } from "../../hooks/use-config";
import { type TPlaygroundResult, usePlayground } from "../../hooks/use-quality";
import { ROUTING_MESSAGE } from "../../messages/routing/message";

export type TRoutingPage = {
	routing: UseQueryResult<TRouting>;
	alias: string;
	setAlias: (alias: string) => void;
	message: string;
	setMessage: (message: string) => void;
	send: () => void;
	playground: UseMutationResult<TPlaygroundResult, Error, TPlaygroundInput>;
};

export const useRoutingPage = (): TRoutingPage => {
	const routing = useRouting();
	const playground = usePlayground();
	const [selected, setSelected] = useState<string | null>(null);
	const [message, setMessage] = useState<string>(ROUTING_MESSAGE.TEST_DEFAULT_MESSAGE);
	const alias = selected ?? A.head(routing.data?.aliases ?? [])?.alias ?? "";
	return {
		routing,
		alias,
		setAlias: setSelected,
		message,
		setMessage,
		send: (): void => {
			if (alias !== "" && message.trim() !== "") {
				playground.mutate({ alias, message: message.trim() });
			}
		},
		playground,
	};
};
