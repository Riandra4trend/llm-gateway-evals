import {
	ERROR_CODE,
	KEY_ISSUE,
	KEY_STATUS,
	MS_PER_DAY,
	RESOURCE,
	type TApiKey,
	type TKeyCreateInput,
	type TKeyUpdateInput,
} from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";
import type { TKeyRecord, TKeyRepo } from "../metering/key-repo";
import type { TRequestRepo } from "../metering/request-repo";
import type { TClock } from "../platform/clock";
import { gatewayError } from "../platform/errors";
import { newKeyId, newKeySecret, SECRET_PREFIX_LENGTH, sha256Hex } from "../platform/ids";
import type { TBudgetLedger } from "../policy/budget-ledger";

export type TKeyService = {
	create: (input: TKeyCreateInput) => { record: TKeyRecord; secret: string };
	authenticate: (secret: string | null) => TKeyRecord;
	update: (id: string, input: TKeyUpdateInput) => TKeyRecord;
	revoke: (id: string) => TKeyRecord;
	list: () => ReadonlyArray<TApiKey>;
	view: (record: TKeyRecord) => TApiKey;
	ensureSystemKey: (input: TKeyCreateInput) => TKeyRecord;
};

export type TKeyServiceDeps = {
	repo: TKeyRepo;
	requests: TRequestRepo;
	ledger: TBudgetLedger;
	clock: TClock;
	aliases: ReadonlySet<string>;
};

export const createKeyService = (deps: TKeyServiceDeps): TKeyService => {
	const assertAliases = (models: ReadonlyArray<string> | undefined): void => {
		const unknown = A.filter(models ?? [], (model) => !deps.aliases.has(model));
		if (A.isNotEmpty(unknown)) {
			throw gatewayError(ERROR_CODE.VALIDATION, [{ loc: ["allowedModels"], msg: KEY_ISSUE.UNKNOWN_ALIAS }]);
		}
	};

	const existing = (id: string): TKeyRecord => {
		const record = deps.repo.findById(id);
		if (record === null) {
			throw gatewayError(ERROR_CODE.NOT_FOUND, { resource: RESOURCE.KEY, id });
		}
		return record;
	};

	const viewWith = (record: TKeyRecord, counts: ReadonlyMap<string, number>): TApiKey => {
		const usage = deps.ledger.usage(record.id);
		return {
			id: record.id,
			name: record.name,
			team: record.team,
			prefix: record.prefix,
			status: record.status,
			piiMode: record.piiMode,
			cacheEnabled: record.cacheEnabled,
			allowedModels: record.allowedModels,
			rpmLimit: record.rpmLimit,
			tpmLimit: record.tpmLimit,
			monthlyBudgetIdr: record.monthlyBudgetIdr,
			monthSpendMicroIdr: usage.spentMicro,
			reservedMicroIdr: usage.reservedMicro,
			requests24h: counts.get(record.id) ?? 0,
			lastUsedAt: record.lastUsedAt,
			createdAt: record.createdAt,
		};
	};

	const recentCounts = (): ReadonlyMap<string, number> =>
		deps.requests.countsSince(deps.clock.now() - MS_PER_DAY);

	return {
		create: (input: TKeyCreateInput): { record: TKeyRecord; secret: string } => {
			assertAliases(input.allowedModels);
			if (deps.repo.findByName(input.name) !== null) {
				throw gatewayError(ERROR_CODE.VALIDATION, [{ loc: ["name"], msg: KEY_ISSUE.NAME_TAKEN }]);
			}
			const secret = newKeySecret();
			const now = deps.clock.now();
			const record: TKeyRecord = {
				...input,
				id: newKeyId(),
				prefix: secret.slice(0, SECRET_PREFIX_LENGTH),
				secretHash: sha256Hex(secret),
				status: KEY_STATUS.ACTIVE,
				createdAt: now,
				updatedAt: now,
				lastUsedAt: null,
			};
			deps.repo.insert(record);
			return { record, secret };
		},
		authenticate: (secret: string | null): TKeyRecord => {
			const record = secret === null ? null : deps.repo.findByHash(sha256Hex(secret));
			if (record === null) {
				throw gatewayError(ERROR_CODE.INVALID_API_KEY);
			}
			if (record.status === KEY_STATUS.REVOKED) {
				throw gatewayError(ERROR_CODE.KEY_REVOKED);
			}
			return record;
		},
		update: (id: string, input: TKeyUpdateInput): TKeyRecord => {
			assertAliases(input.allowedModels);
			const definedInput = D.filter(input as Record<string, unknown>, (value) => value !== undefined);
			const updated: TKeyRecord = { ...existing(id), ...definedInput, updatedAt: deps.clock.now() };
			deps.repo.update(updated);
			return updated;
		},
		revoke: (id: string): TKeyRecord => {
			const revoked: TKeyRecord = {
				...existing(id),
				status: KEY_STATUS.REVOKED,
				updatedAt: deps.clock.now(),
			};
			deps.repo.update(revoked);
			return revoked;
		},
		list: (): ReadonlyArray<TApiKey> => {
			const counts = recentCounts();
			return A.map(deps.repo.list(), (record) => viewWith(record, counts));
		},
		view: (record: TKeyRecord): TApiKey => viewWith(record, recentCounts()),
		ensureSystemKey: (input: TKeyCreateInput): TKeyRecord => {
			const existing = deps.repo.findByName(input.name);
			if (existing !== null) {
				return existing;
			}
			const now = deps.clock.now();
			const unusable = newKeySecret();
			const record: TKeyRecord = {
				...input,
				id: newKeyId(),
				prefix: unusable.slice(0, SECRET_PREFIX_LENGTH),
				secretHash: sha256Hex(unusable + newKeySecret()),
				status: KEY_STATUS.ACTIVE,
				createdAt: now,
				updatedAt: now,
				lastUsedAt: null,
			};
			deps.repo.insert(record);
			return record;
		},
	};
};
