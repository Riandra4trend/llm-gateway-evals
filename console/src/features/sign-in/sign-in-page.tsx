import { Lock } from "lucide-react";
import type { FC, ReactElement } from "react";
import { BUTTON_VARIANT, Button } from "../../components/ui/button";
import { Field, TextInput } from "../../components/ui/field";
import { COMMON_MESSAGE } from "../../messages/common/message";
import { SIGN_IN_MESSAGE } from "../../messages/sign-in/message";
import { useSignIn } from "./use-sign-in";

const TOKEN_INPUT = "admin-token";

export const SignInPage: FC = (): ReactElement => {
	const signIn = useSignIn();
	return (
		<main className="flex min-h-screen items-center justify-center bg-bg px-4">
			<div className="w-full max-w-sm">
				<div className="mb-5 flex items-center gap-2.5">
					<img src="/favicon.svg" alt="" className="size-8" />
					<div className="leading-tight">
						<p className="text-sm font-semibold text-ink">{COMMON_MESSAGE.PRODUCT}</p>
						<p className="text-xs text-ink-3">{COMMON_MESSAGE.PRODUCT_SUBTITLE}</p>
					</div>
				</div>
				<form
					onSubmit={signIn.submit}
					className="space-y-4 rounded-lg border border-line bg-panel p-5 shadow-panel"
				>
					<div>
						<h1 className="text-base font-semibold text-ink">{SIGN_IN_MESSAGE.TITLE}</h1>
						<p className="mt-1 text-xs text-ink-2">{SIGN_IN_MESSAGE.SUBTITLE}</p>
					</div>
					<Field label={SIGN_IN_MESSAGE.TOKEN} hint={SIGN_IN_MESSAGE.TOKEN_HINT} htmlFor={TOKEN_INPUT}>
						<TextInput
							id={TOKEN_INPUT}
							type="password"
							autoComplete="off"
							required
							value={signIn.token}
							onChange={(event) => signIn.setToken(event.target.value)}
							className="font-mono"
						/>
					</Field>
					{signIn.error === null ? null : (
						<p role="alert" className="rounded-md bg-fail-soft px-3 py-2 text-xs text-fail-ink">
							{signIn.error}
						</p>
					)}
					<Button
						type="submit"
						variant={BUTTON_VARIANT.PRIMARY}
						className="w-full"
						disabled={signIn.submitting || signIn.token.trim() === ""}
						icon={<Lock size={14} aria-hidden />}
					>
						{signIn.submitting ? SIGN_IN_MESSAGE.CHECKING : SIGN_IN_MESSAGE.SUBMIT}
					</Button>
				</form>
			</div>
		</main>
	);
};
