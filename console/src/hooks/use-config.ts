import {
	API_PATH,
	apiKeyListSchema,
	apiKeySchema,
	keyCreatedSchema,
	pathWith,
	promptListSchema,
	promptSchema,
	routingSchema,
	type TApiKey,
	type TApiKeyList,
	type TKeyCreated,
	type TKeyCreateInput,
	type TKeyUpdateInput,
	type TPrompt,
	type TPromptLabelInput,
	type TPromptList,
	type TRouting,
} from "@lge/contracts";
import {
	type UseMutationResult,
	type UseQueryResult,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { apiFetch, apiGet } from "../lib/api-client";
import { HTTP_METHOD, QUERY_KEY, REFRESH_MS } from "./query-keys";

export type TKeyUpdate = {
	id: string;
	input: TKeyUpdateInput;
};

export type TLabelMove = TPromptLabelInput & {
	name: string;
};

export const useKeys = (): UseQueryResult<TApiKeyList> =>
	useQuery({ queryKey: [QUERY_KEY.KEYS], queryFn: () => apiGet(API_PATH.ADMIN_KEYS, apiKeyListSchema) });

export const useRouting = (): UseQueryResult<TRouting> =>
	useQuery({
		queryKey: [QUERY_KEY.ROUTING],
		queryFn: () => apiGet(API_PATH.ADMIN_ROUTING, routingSchema),
		refetchInterval: REFRESH_MS.ROUTING,
	});

export const usePrompts = (): UseQueryResult<TPromptList> =>
	useQuery({
		queryKey: [QUERY_KEY.PROMPTS],
		queryFn: () => apiGet(API_PATH.ADMIN_PROMPTS, promptListSchema),
	});

export const useCreateKey = (): UseMutationResult<TKeyCreated, Error, TKeyCreateInput> => {
	const client = useQueryClient();
	return useMutation({
		mutationFn: async (input: TKeyCreateInput) =>
			(
				await apiFetch(API_PATH.ADMIN_KEYS, keyCreatedSchema, {
					method: HTTP_METHOD.POST,
					body: JSON.stringify(input),
				})
			).data,
		onSuccess: () => client.invalidateQueries({ queryKey: [QUERY_KEY.KEYS] }),
	});
};

export const useUpdateKey = (): UseMutationResult<TApiKey, Error, TKeyUpdate> => {
	const client = useQueryClient();
	return useMutation({
		mutationFn: async (update: TKeyUpdate) =>
			(
				await apiFetch(pathWith(API_PATH.ADMIN_KEY, { id: update.id }), apiKeySchema, {
					method: HTTP_METHOD.PATCH,
					body: JSON.stringify(update.input),
				})
			).data,
		onSuccess: () => client.invalidateQueries({ queryKey: [QUERY_KEY.KEYS] }),
	});
};

export const useRevokeKey = (): UseMutationResult<TApiKey, Error, string> => {
	const client = useQueryClient();
	return useMutation({
		mutationFn: async (id: string) =>
			(
				await apiFetch(pathWith(API_PATH.ADMIN_KEY_REVOKE, { id }), apiKeySchema, {
					method: HTTP_METHOD.POST,
				})
			).data,
		onSuccess: () => client.invalidateQueries({ queryKey: [QUERY_KEY.KEYS] }),
	});
};

export const useMoveLabel = (): UseMutationResult<TPrompt, Error, TLabelMove> => {
	const client = useQueryClient();
	return useMutation({
		mutationFn: async (move: TLabelMove) =>
			(
				await apiFetch(pathWith(API_PATH.ADMIN_PROMPT_LABELS, { name: move.name }), promptSchema, {
					method: HTTP_METHOD.POST,
					body: JSON.stringify({ label: move.label, version: move.version }),
				})
			).data,
		onSuccess: () => client.invalidateQueries({ queryKey: [QUERY_KEY.PROMPTS] }),
	});
};
