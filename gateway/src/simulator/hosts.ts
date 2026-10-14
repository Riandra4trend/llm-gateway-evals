import { A, D } from "@mobily/ts-belt";
import type { TGatewayConfig } from "../bootstrap/gateway-config";

export const simulatorHosts = (config: TGatewayConfig): Readonly<Record<string, string>> =>
	D.fromPairs(
		A.map(config.providers, (provider): readonly [string, string] => [
			new URL(provider.baseUrl).host,
			provider.id,
		]),
	);
