export const ERROR_UI_CODE = {
	NETWORK: "network",
	UNEXPECTED: "unexpected",
	PARSE: "parse",
} as const;

export const ERROR_MESSAGE = {
	TITLE: "This view could not load",
	REFERENCE: "Reference",
	NETWORK: "The gateway did not answer. Check that it is running and try again.",
	UNAUTHORIZED: "Your admin session has ended. Sign in again with the admin token.",
	NOT_FOUND: "This item does not exist or has been removed.",
	VALIDATION: "Some values are not valid. Check the highlighted fields.",
	PARSE:
		"The gateway answered in a shape this console does not understand. Update the console or the gateway.",
	SERVER: "The gateway hit an internal error. Quote the reference when you report it.",
	UNEXPECTED: "Something unexpected happened.",
} as const;
