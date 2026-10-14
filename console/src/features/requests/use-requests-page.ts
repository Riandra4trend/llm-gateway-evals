import {
	REQUEST_STATUS,
	type TApiKey,
	type TRequestDetail,
	type TRequestPage,
	type TRequestRow,
	type TRequestStatus,
} from "@lge/contracts";
import { A, D, G } from "@mobily/ts-belt";
import type { InfiniteData, UseInfiniteQueryResult, UseQueryResult } from "@tanstack/react-query";
import { useState } from "react";
import { useSearchParams } from "react-router";
import { useKeys } from "../../hooks/use-config";
import { useDebounced } from "../../hooks/use-debounced";
import { type TRowNavigation, useRowNavigation } from "../../hooks/use-keyboard";
import { flattenPages, type TRequestFilters, useRequestDetail, useRequests } from "../../hooks/use-traffic";
import { QUERY_PARAM } from "../../shared/routes";

const SEARCH_DEBOUNCE_MS = 250;
const PII_ON = "1";

export type TRequestsPage = {
	filters: TRequestFilters;
	search: string;
	setSearch: (value: string) => void;
	setStatus: (value: string) => void;
	setKey: (value: string) => void;
	setPii: (value: boolean) => void;
	requests: UseInfiniteQueryResult<InfiniteData<TRequestPage, string | null>>;
	rows: ReadonlyArray<TRequestRow>;
	total: number;
	keys: ReadonlyArray<TApiKey>;
	selectedId: string | null;
	open: (id: string) => void;
	close: () => void;
	detail: UseQueryResult<TRequestDetail>;
	navigation: TRowNavigation;
};

const asStatus = (value: string | null): TRequestStatus | null =>
	A.find(D.values(REQUEST_STATUS), (status) => status === value) ?? null;

export const useRequestsPage = (): TRequestsPage => {
	const [params, setParams] = useSearchParams();
	const [search, setSearch] = useState(params.get(QUERY_PARAM.SEARCH) ?? "");
	const q = useDebounced(search, SEARCH_DEBOUNCE_MS);
	const filters: TRequestFilters = {
		status: asStatus(params.get(QUERY_PARAM.STATUS)),
		keyId: params.get(QUERY_PARAM.KEY),
		pii: params.get(QUERY_PARAM.PII) === PII_ON,
		q,
	};
	const update = (name: string, value: string): void =>
		setParams(
			(previous) => {
				const next = new URLSearchParams(previous);
				if (value === "") {
					next.delete(name);
				} else {
					next.set(name, value);
				}
				return next;
			},
			{ replace: true },
		);
	const requests = useRequests(filters);
	const rows = flattenPages(requests.data);
	const selectedId = params.get(QUERY_PARAM.REQUEST);
	const open = (id: string): void => update(QUERY_PARAM.REQUEST, id);
	const navigation = useRowNavigation(A.length(rows), (index) => {
		const row = A.get(rows, index);
		if (G.isNotNullable(row)) {
			open(row.id);
		}
	});
	return {
		filters,
		search,
		setSearch,
		setStatus: (value: string): void => update(QUERY_PARAM.STATUS, value),
		setKey: (value: string): void => update(QUERY_PARAM.KEY, value),
		setPii: (value: boolean): void => update(QUERY_PARAM.PII, value ? PII_ON : ""),
		requests,
		rows,
		total: requests.data?.pages[0]?.total ?? 0,
		keys: useKeys().data?.items ?? [],
		selectedId,
		open,
		close: (): void => update(QUERY_PARAM.REQUEST, ""),
		detail: useRequestDetail(selectedId),
		navigation,
	};
};
