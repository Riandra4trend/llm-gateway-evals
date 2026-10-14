import { MICRO_PER_RUPIAH, MS_PER_SECOND, WIB_TIME_ZONE } from "@lge/contracts";
import { match } from "ts-pattern";
import { COMMON_MESSAGE } from "../messages/common/message";

const RUPIAH_LOCALE = "id-ID";
const METRIC_LOCALE = "en-US";
const TIME_LOCALE = "en-GB";
const CURRENCY = "IDR";
const PRECISE_BELOW_RUPIAH = 100;
const SIGN_PLUS = "+";

const rupiahWhole = new Intl.NumberFormat(RUPIAH_LOCALE, {
	style: "currency",
	currency: CURRENCY,
	maximumFractionDigits: 0,
});
const rupiahPrecise = new Intl.NumberFormat(RUPIAH_LOCALE, {
	style: "currency",
	currency: CURRENCY,
	minimumFractionDigits: 2,
	maximumFractionDigits: 2,
});
const integer = new Intl.NumberFormat(METRIC_LOCALE);
const compact = new Intl.NumberFormat(METRIC_LOCALE, { notation: "compact", maximumFractionDigits: 1 });
const clock = new Intl.DateTimeFormat(TIME_LOCALE, {
	timeZone: WIB_TIME_ZONE,
	hour: "2-digit",
	minute: "2-digit",
	second: "2-digit",
	hourCycle: "h23",
});
const dayTime = new Intl.DateTimeFormat(TIME_LOCALE, {
	timeZone: WIB_TIME_ZONE,
	day: "2-digit",
	month: "short",
	hour: "2-digit",
	minute: "2-digit",
	hourCycle: "h23",
});
const hourOnly = new Intl.DateTimeFormat(TIME_LOCALE, {
	timeZone: WIB_TIME_ZONE,
	hour: "2-digit",
	minute: "2-digit",
	hourCycle: "h23",
});
const dayOnly = new Intl.DateTimeFormat(TIME_LOCALE, {
	timeZone: WIB_TIME_ZONE,
	weekday: "short",
	day: "2-digit",
});

export const formatRupiahMicro = (micro: number): string => {
	const rupiah = micro / MICRO_PER_RUPIAH;
	return Math.abs(rupiah) < PRECISE_BELOW_RUPIAH ? rupiahPrecise.format(rupiah) : rupiahWhole.format(rupiah);
};

export const formatRupiah = (rupiah: number): string => rupiahWhole.format(rupiah);

export const formatInteger = (value: number): string => integer.format(value);

export const formatCompact = (value: number): string => compact.format(value);

export const formatPercent = (ratio: number, digits = 1): string => `${(ratio * 100).toFixed(digits)}%`;

export const formatDuration = (ms: number | null): string =>
	match(ms)
		.with(null, () => COMMON_MESSAGE.NOT_SET)
		.when(
			(value) => value < MS_PER_SECOND,
			(value) => `${Math.round(value)} ${COMMON_MESSAGE.MS}`,
		)
		.otherwise((value) => `${(value / MS_PER_SECOND).toFixed(2)} ${COMMON_MESSAGE.SECONDS}`);

export const formatClock = (ms: number): string => clock.format(ms);

export const formatDayTime = (ms: number): string => dayTime.format(ms);

export const formatHour = (ms: number): string => hourOnly.format(ms);

export const formatDay = (ms: number): string => dayOnly.format(ms);

export const formatSigned = (value: number, digits = 3): string =>
	(value > 0 ? SIGN_PLUS : "") + value.toFixed(digits);

export const fill = (template: string, values: Readonly<Record<string, string | number>>): string =>
	template.replace(/\{(\w+)\}/g, (whole: string, key: string): string =>
		values[key] === undefined ? whole : String(values[key]),
	);
