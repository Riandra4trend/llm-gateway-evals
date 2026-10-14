import { API_PATH, apiKeyListSchema } from "@lge/contracts";
import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router";
import { apiGet, errorCopy, isUnauthorized } from "../../lib/api-client";
import { writeSessionToken } from "../../lib/storage";
import { SIGN_IN_MESSAGE } from "../../messages/sign-in/message";
import { ROUTE } from "../../shared/routes";

export type TSignIn = {
	token: string;
	setToken: (token: string) => void;
	error: string | null;
	submitting: boolean;
	submit: (event: FormEvent<HTMLFormElement>) => void;
};

export const useSignIn = (): TSignIn => {
	const navigate = useNavigate();
	const [token, setToken] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	const submit = (event: FormEvent<HTMLFormElement>): void => {
		event.preventDefault();
		setSubmitting(true);
		setError(null);
		writeSessionToken(token.trim());
		apiGet(API_PATH.ADMIN_KEYS, apiKeyListSchema)
			.then(() => navigate(ROUTE.OVERVIEW))
			.catch((failure: unknown) => {
				writeSessionToken(null);
				setError(isUnauthorized(failure) ? SIGN_IN_MESSAGE.INVALID : errorCopy(failure));
			})
			.finally(() => setSubmitting(false));
	};

	return { token, setToken, error, submitting, submit };
};
