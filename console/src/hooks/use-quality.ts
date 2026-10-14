import {
	API_PATH,
	chatCompletionResponseSchema,
	evalReportSchema,
	evalRunListSchema,
	HEADER,
	pathWith,
	piiPreviewSchema,
	type TEvalReport,
	type TEvalRunList,
	type TPiiPreview,
	type TPiiPreviewInput,
	type TPlaygroundInput,
} from "@lge/contracts";
import {
	keepPreviousData,
	type UseMutationResult,
	type UseQueryResult,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { apiFetch, apiGet } from "../lib/api-client";
import { HTTP_METHOD, QUERY_KEY } from "./query-keys";

export type TPlaygroundResult = {
	answer: string;
	providerId: string;
	model: string;
	attempts: number;
	costMicroIdr: number;
	requestId: string;
};

export const useEvalRuns = (): UseQueryResult<TEvalRunList> =>
	useQuery({
		queryKey: [QUERY_KEY.EVAL_RUNS],
		queryFn: () => apiGet(API_PATH.ADMIN_EVAL_RUNS, evalRunListSchema),
	});

export const useEvalRun = (id: string): UseQueryResult<TEvalReport> =>
	useQuery({
		queryKey: [QUERY_KEY.EVAL_RUN, id],
		queryFn: () => apiGet(pathWith(API_PATH.ADMIN_EVAL_RUN, { id }), evalReportSchema),
	});

export const usePiiPreview = (input: TPiiPreviewInput): UseQueryResult<TPiiPreview> =>
	useQuery({
		queryKey: [API_PATH.ADMIN_PII_PREVIEW, input],
		queryFn: async () =>
			(
				await apiFetch(API_PATH.ADMIN_PII_PREVIEW, piiPreviewSchema, {
					method: HTTP_METHOD.POST,
					body: JSON.stringify(input),
				})
			).data,
		placeholderData: keepPreviousData,
	});

export const usePlayground = (): UseMutationResult<TPlaygroundResult, Error, TPlaygroundInput> => {
	const client = useQueryClient();
	return useMutation({
		mutationFn: async (input: TPlaygroundInput): Promise<TPlaygroundResult> => {
			const result = await apiFetch(API_PATH.ADMIN_PLAYGROUND, chatCompletionResponseSchema, {
				method: HTTP_METHOD.POST,
				body: JSON.stringify(input),
			});
			return {
				answer: result.data.choices[0]?.message.content ?? "",
				providerId: result.headers.get(HEADER.GATEWAY_PROVIDER) ?? "",
				model: result.headers.get(HEADER.GATEWAY_MODEL) ?? result.data.model,
				attempts: Number(result.headers.get(HEADER.GATEWAY_ATTEMPTS) ?? 1),
				costMicroIdr: Number(result.headers.get(HEADER.GATEWAY_COST) ?? 0),
				requestId: result.headers.get(HEADER.REQUEST_ID) ?? "",
			};
		},
		onSuccess: () => client.invalidateQueries({ queryKey: [QUERY_KEY.ROUTING] }),
	});
};
