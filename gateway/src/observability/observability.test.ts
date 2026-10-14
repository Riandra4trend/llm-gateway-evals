import { BREAKER_STATE, SPAN_STATUS } from "@lge/contracts";
import { describe, expect, it } from "vitest";
import { createVirtualClock } from "../platform/virtual-clock";
import { createGatewayMetrics, METRIC } from "./gateway-metrics";
import { createMetricsRegistry } from "./metrics-registry";
import { createTrace, formatTraceparent, parseTraceparent } from "./tracer";

describe("metrics registry", () => {
	it("renders counters with sorted, escaped labels", () => {
		const registry = createMetricsRegistry();
		const counter = registry.counter("demo_total", "Demo counter");
		counter.inc({ team: 'Tim "Risiko"', alias: "chat-default" });
		counter.inc({ alias: "chat-default", team: 'Tim "Risiko"' }, 2);
		expect(registry.render()).toBe(
			'# HELP demo_total Demo counter\n# TYPE demo_total counter\ndemo_total{alias="chat-default",team="Tim \\"Risiko\\""} 3\n',
		);
	});

	it("renders cumulative histogram buckets with +Inf, sum and count", () => {
		const registry = createMetricsRegistry();
		const histogram = registry.histogram("latency_seconds", "Latency", [1, 0.5]);
		histogram.observe({ provider: "a" }, 0.2);
		histogram.observe({ provider: "a" }, 0.7);
		histogram.observe({ provider: "a" }, 3);
		expect(registry.render().split("\n")).toEqual([
			"# HELP latency_seconds Latency",
			"# TYPE latency_seconds histogram",
			'latency_seconds_bucket{le="0.5",provider="a"} 1',
			'latency_seconds_bucket{le="1",provider="a"} 2',
			'latency_seconds_bucket{le="+Inf",provider="a"} 3',
			'latency_seconds_sum{provider="a"} 3.9',
			'latency_seconds_count{provider="a"} 3',
			"",
		]);
	});

	it("exposes the gateway metric families and the build version", () => {
		const metrics = createGatewayMetrics("0.1.0");
		metrics.breaker("openai-sim", BREAKER_STATE.OPEN);
		const text = metrics.render();
		expect(text).toContain(`${METRIC.BUILD_INFO}{version="0.1.0"} 1`);
		expect(text).toContain(`${METRIC.CIRCUIT_STATE}{provider="openai-sim"} 2`);
		expect(text).toContain(`# TYPE ${METRIC.REQUEST_DURATION} histogram`);
	});
});

describe("trace context", () => {
	it("continues a valid incoming traceparent and rejects malformed ones", () => {
		const header = formatTraceparent("4bf92f3577b34da6a3ce929d0e0e4736", "00f067aa0ba902b7");
		expect(parseTraceparent(header)).toEqual({
			traceId: "4bf92f3577b34da6a3ce929d0e0e4736",
			parentSpanId: "00f067aa0ba902b7",
		});
		expect(parseTraceparent("00-00000000000000000000000000000000-00f067aa0ba902b7-01")).toBeNull();
		expect(parseTraceparent("garbage")).toBeNull();
		const trace = createTrace(createVirtualClock(0), "root", header);
		expect(trace.traceId).toBe("4bf92f3577b34da6a3ce929d0e0e4736");
	});

	it("records child spans with their parent and timing", async () => {
		const clock = createVirtualClock(1_000, { autoAdvance: false });
		const trace = createTrace(clock, "root");
		const child = trace.start("chat sim-fast", trace.root.spanId, { "gateway.attempt": 1 });
		await clock.advanceBy(250);
		child.setAttributes({ "gateway.outcome": "ok" });
		child.end();
		trace.root.end(SPAN_STATUS.OK);
		const [first, second] = trace.spans();
		expect(first).toMatchObject({
			name: "chat sim-fast",
			parentSpanId: trace.root.spanId,
			startMs: 1_000,
			endMs: 1_250,
			attributes: { "gateway.attempt": 1, "gateway.outcome": "ok" },
		});
		expect(second?.parentSpanId).toBeNull();
	});
});
