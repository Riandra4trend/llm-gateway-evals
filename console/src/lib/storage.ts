import { STORAGE_KEY, THEME, type TTheme } from "../shared/routes";

const THEME_ATTRIBUTE = "data-theme";
const memory = new Map<string, string>();

const read = (storage: () => Storage, key: string): string | null => {
	try {
		return storage().getItem(key);
	} catch {
		return memory.get(key) ?? null;
	}
};

const write = (storage: () => Storage, key: string, value: string | null): void => {
	if (value === null) {
		memory.delete(key);
	} else {
		memory.set(key, value);
	}
	try {
		if (value === null) {
			storage().removeItem(key);
		} else {
			storage().setItem(key, value);
		}
	} catch {
		return;
	}
};

const session = (): Storage => window.sessionStorage;
const local = (): Storage => window.localStorage;

export const readSessionToken = (): string | null =>
	read(session, STORAGE_KEY.SESSION) ?? memory.get(STORAGE_KEY.SESSION) ?? null;

export const writeSessionToken = (token: string | null): void => write(session, STORAGE_KEY.SESSION, token);

export const readTheme = (): TTheme =>
	document.documentElement.getAttribute(THEME_ATTRIBUTE) === THEME.DARK ? THEME.DARK : THEME.LIGHT;

export const applyTheme = (theme: TTheme): void => {
	document.documentElement.setAttribute(THEME_ATTRIBUTE, theme);
	write(local, STORAGE_KEY.THEME, theme);
};
