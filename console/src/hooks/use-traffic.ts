import {
	API_PATH,
	HEALTH_STATUS,
	overviewSchema,
	pathWith,
	requestDetailSchema,
	requestPageSchema,
	type TOverview,
	type TOverviewWindow,
	type TRequestDetail,
	type TRequestPage,
	type TRequestStatus,
	UPSTREAM_MODE,
} from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";
import {
	type InfiniteData,
	keepPreviousData,
	type UseInfiniteQueryResult,
	type UseQueryResult,
	useInfiniteQuery,
	useQuery,
} from "@tanstack/react-query";
import { z } from "zod";
import { apiGet } from "../lib/api-client";
import { QUERY_KEY, REFRESH_MS } from "./query-keys";

export type TRequestFilters = {
	status: TRequestStatus | null;
	keyId: string | null;
	pii: boolean;
	q: string;
};

const healthSchema = z.object({
	status: z.enum(HEALTH_STATUS),
	version: z.string(),
	upstreamMode: z.enum(UPSTREAM_MODE),
});
export type THealth = z.infer<typeof healthSchema>;

const PAGE_SIZE = 50;
const QUERY_NAME = {
	WINDOW: "window",
	STATUS: "status",
	KEY: "keyId",
	PII: "pii",
	SEARCH: "q",
	CURSOR: "cursor",
	LIMIT: "limit",
} as const;
const PII_ANY = "any";

const requestQuery = (filters: TRequestFilters, cursor: string | null): string => {
	const params = new URLSearchParams(
		D.toPairs(
			D.filter(
				{
					[QUERY_NAME.STATUS]: filters.status ?? "",
					[QUERY_NAME.KEY]: filters.keyId ?? "",
					[QUERY_NAME.PII]: filters.pii ? PII_ANY : "",
					[QUERY_NAME.SEARCH]: filters.q.trim(),
					[QUERY_NAME.CURSOR]: cursor ?? "",
					[QUERY_NAME.LIMIT]: String(PAGE_SIZE),
				},
				(value) => value !== "",
			) as Record<string, string>,
		) as Array<[string, string]>,
	);
	return `${API_PATH.ADMIN_REQUESTS}?${params.toString()}`;
};

export const useHealth = (): UseQueryResult<THealth> =>
	useQuery({
		queryKey: [QUERY_KEY.HEALTH],
		queryFn: () => apiGet(API_PATH.HEALTH, healthSchema),
		refetchInterval: REFRESH_MS.HEALTH,
	});

export const useOverview = (window: TOverviewWindow): UseQueryResult<TOverview> =>
	useQuery({
		queryKey: [QUERY_KEY.OVERVIEW, window],
		queryFn: () => apiGet(`${API_PATH.ADMIN_OVERVIEW}?${QUERY_NAME.WINDOW}=${window}`, overviewSchema),
		refetchInterval: REFRESH_MS.OVERVIEW,
		placeholderData: keepPreviousData,
	});

export const useRequests = (
	filters: TRequestFilters,
): UseInfiniteQueryResult<InfiniteData<TRequestPage, string | null>> =>
	useInfiniteQuery({
		queryKey: [QUERY_KEY.REQUESTS, filters],
		queryFn: ({ pageParam }) => apiGet(requestQuery(filters, pageParam), requestPageSchema),
		initialPageParam: null as string | null,
		getNextPageParam: (last) => last.nextCursor,
		placeholderData: keepPreviousData,
	});

export const useRequestDetail = (id: string | null): UseQueryResult<TRequestDetail> =>
	useQuery({
		queryKey: [QUERY_KEY.REQUEST, id],
		queryFn: () => apiGet(pathWith(API_PATH.ADMIN_REQUEST, { id: id ?? "" }), requestDetailSchema),
		enabled: id !== null,
	});

export const flattenPages = (
	data: InfiniteData<TRequestPage, string | null> | undefined,
): TRequestPage["items"] => A.flat(A.map(data?.pages ?? [], (page) => page.items));
