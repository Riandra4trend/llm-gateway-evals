import type { FC, ReactElement } from "react";

export type TMiniIntervalProps = {
	low: number;
	mean: number;
	high: number;
	margin: number;
	extent: number;
	label: string;
};

const WIDTH = 132;
const HEIGHT = 18;
const PAD = 7;
const PADDING = 1.1;
const MIN_EXTENT = 0.01;
const DOT = 3.5;
const RING = 1.5;

export const MiniInterval: FC<TMiniIntervalProps> = (props): ReactElement => {
	const extent = Math.max(props.extent, MIN_EXTENT) * PADDING;
	const toX = (value: number): number => PAD + ((value + extent) / (2 * extent)) * (WIDTH - 2 * PAD);
	const middle = HEIGHT / 2;
	return (
		<svg width={WIDTH} height={HEIGHT} role="img" aria-label={props.label} className="shrink-0">
			<line x1={toX(0)} x2={toX(0)} y1={2} y2={HEIGHT - 2} className="stroke-axis" strokeWidth={1} />
			<line
				x1={toX(-props.margin)}
				x2={toX(-props.margin)}
				y1={2}
				y2={HEIGHT - 2}
				className="stroke-warn"
				strokeWidth={1}
			/>
			<line
				x1={toX(props.low)}
				x2={toX(props.high)}
				y1={middle}
				y2={middle}
				className="stroke-data-1"
				strokeWidth={2}
				strokeLinecap="round"
			/>
			<circle cx={toX(props.mean)} cy={middle} r={DOT + RING} className="fill-panel" />
			<circle cx={toX(props.mean)} cy={middle} r={DOT} className="fill-data-1" />
		</svg>
	);
};
