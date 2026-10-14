export const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
export const WIB_TIME_ZONE = "Asia/Jakarta";
export const MS_PER_SECOND = 1_000;
export const MS_PER_MINUTE = 60 * MS_PER_SECOND;
export const MS_PER_HOUR = 60 * MS_PER_MINUTE;
export const MS_PER_DAY = 24 * MS_PER_HOUR;

export type TMonthWindow = {
	start: number;
	end: number;
	key: string;
};

export const wibMonthWindow = (nowMs: number): TMonthWindow => {
	const shifted = new Date(nowMs + WIB_OFFSET_MS);
	const year = shifted.getUTCFullYear();
	const month = shifted.getUTCMonth();
	return {
		start: Date.UTC(year, month, 1) - WIB_OFFSET_MS,
		end: Date.UTC(year, month + 1, 1) - WIB_OFFSET_MS,
		key: `${year}-${String(month + 1).padStart(2, "0")}`,
	};
};

export const wibDayStart = (nowMs: number): number => {
	const shifted = nowMs + WIB_OFFSET_MS;
	return shifted - (shifted % MS_PER_DAY) - WIB_OFFSET_MS;
};

export const wibHourOfDay = (nowMs: number): number => new Date(nowMs + WIB_OFFSET_MS).getUTCHours();
