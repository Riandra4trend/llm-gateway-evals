import { PII_MODE, type TPiiMode } from "@lge/contracts";
import { A, D } from "@mobily/ts-belt";
import type { TSegmentOption } from "../components/ui/segmented";
import { PII_MODE_HINT, PII_MODE_LABEL } from "../messages/labels/message";

export const PII_MODE_OPTIONS: ReadonlyArray<TSegmentOption> = A.map(D.values(PII_MODE), (mode) => ({
	value: mode,
	label: PII_MODE_LABEL[mode],
	title: PII_MODE_HINT[mode],
}));

export const isPiiMode = (value: string): value is TPiiMode => A.includes(D.values(PII_MODE), value);
