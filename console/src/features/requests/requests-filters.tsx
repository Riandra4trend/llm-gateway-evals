import { REQUEST_STATUS, type TApiKey } from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";
import { Search } from "lucide-react";
import type { FC, ReactElement } from "react";
import { Checkbox, Select, TextInput } from "../../components/ui/field";
import { SEARCH_INPUT_ID } from "../../hooks/use-shell";
import type { TRequestFilters } from "../../hooks/use-traffic";
import { REQUEST_STATUS_LABEL } from "../../messages/labels/message";
import { REQUESTS_MESSAGE } from "../../messages/requests/message";

export type TRequestsFiltersProps = {
	filters: TRequestFilters;
	search: string;
	keys: ReadonlyArray<TApiKey>;
	count: string;
	onSearch: (value: string) => void;
	onStatus: (value: string) => void;
	onKey: (value: string) => void;
	onPii: (value: boolean) => void;
};

export const RequestsFilters: FC<TRequestsFiltersProps> = (props): ReactElement => (
	<div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
		<div className="relative w-full sm:w-72">
			<Search
				size={14}
				className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-3"
				aria-hidden
			/>
			<TextInput
				id={SEARCH_INPUT_ID}
				type="search"
				value={props.search}
				placeholder={REQUESTS_MESSAGE.SEARCH}
				aria-label={REQUESTS_MESSAGE.SEARCH_LABEL}
				className="pl-8"
				onChange={(event) => props.onSearch(event.target.value)}
			/>
		</div>
		<div className="w-[calc(50%-0.25rem)] sm:w-44">
			<Select
				aria-label={REQUESTS_MESSAGE.FILTER_STATUS}
				value={props.filters.status ?? ""}
				onChange={(event) => props.onStatus(event.target.value)}
			>
				<option value="">{REQUESTS_MESSAGE.FILTER_ALL_STATUSES}</option>
				{A.map(D.values(REQUEST_STATUS), (status) => (
					<option key={status} value={status}>
						{REQUEST_STATUS_LABEL[status]}
					</option>
				))}
			</Select>
		</div>
		<div className="w-[calc(50%-0.25rem)] sm:w-52">
			<Select
				aria-label={REQUESTS_MESSAGE.FILTER_KEY}
				value={props.filters.keyId ?? ""}
				onChange={(event) => props.onKey(event.target.value)}
			>
				<option value="">{REQUESTS_MESSAGE.FILTER_ALL_KEYS}</option>
				{A.map(props.keys, (key) => (
					<option key={key.id} value={key.id}>
						{key.name}
					</option>
				))}
			</Select>
		</div>
		<Checkbox
			label={REQUESTS_MESSAGE.FILTER_PII}
			checked={props.filters.pii}
			onChange={(event) => props.onPii(event.target.checked)}
		/>
		<p className="tabular ml-auto text-xs text-ink-3">{props.count}</p>
	</div>
);
